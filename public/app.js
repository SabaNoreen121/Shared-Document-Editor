const state = { user: null, documentId: null, saveTimer: null, dirty: false, authMode: "login", authBound: false };
const el = id => document.getElementById(id);

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function toast(message) {
  el("toast").textContent = message;
  el("toast").classList.add("show");
  setTimeout(() => el("toast").classList.remove("show"), 2200);
}

async function init() {
  try {
    const session = await api("/api/session");
    if (!session.user) {
      openAuth("login");
      bindAuthEvents();
      return;
    }
    state.user = session.user;
  } catch {
    openAuth("login");
    bindAuthEvents();
    return;
  }
  setupAuthenticatedApp();
}

async function setupAuthenticatedApp() {
  bindAuthEvents();
  el("accountButton").textContent = state.user.name;
  el("accountButton").title = `${state.user.email} — sign out`;
  await loadDocuments();
  bindEvents();
}

function openAuth(mode) {
  state.authMode = mode;
  el("authName").value = "";
  el("authEmail").value = "";
  el("authPassword").value = "";
  el("authError").textContent = "";
  const signup = mode === "signup";
  el("nameField").hidden = !signup;
  el("authName").required = signup;
  el("authPassword").autocomplete = signup ? "new-password" : "current-password";
  el("authTitle").textContent = signup ? "Create your account" : "Welcome back";
  el("authSubtitle").textContent = signup ? "Create an account to start sharing documents." : "Sign in to open and share documents.";
  el("authSubmit").textContent = signup ? "Create account" : "Sign in";
  el("authMode").textContent = signup ? "Already have an account? Sign in" : "Create an account";
  el("authDialog").showModal();
}

function bindAuthEvents() {
  if (state.authBound) return;
  state.authBound = true;
  el("authMode").addEventListener("click", () => openAuth(state.authMode === "login" ? "signup" : "login"));
  el("authForm").addEventListener("submit", async event => {
    event.preventDefault();
    el("authError").textContent = "";
    const signup = state.authMode === "signup";
    const body = {
      email: el("authEmail").value,
      password: el("authPassword").value,
      ...(signup ? { name: el("authName").value } : {})
    };
    try {
      const result = await api(signup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(body)
      });
      state.user = result.user;
      el("authDialog").close();
      await setupAuthenticatedApp();
    } catch (error) {
      el("authError").textContent = error.message;
    }
  });
}

async function loadDocuments(preferredId) {
  const { documents } = await api("/api/documents");
  el("documentList").innerHTML = documents.map(doc => `
    <button class="document-item ${doc.id === state.documentId ? "active" : ""}" data-id="${doc.id}">
      <span class="document-item-title">${escapeHtml(doc.title)}</span>
      <span class="document-item-meta">${doc.relation === "owned" ? "Owned by you" : "Shared with you"}</span>
    </button>`).join("");
  el("documentList").querySelectorAll(".document-item").forEach(button =>
    button.addEventListener("click", () => openDocument(button.dataset.id)));

  if (preferredId) return openDocument(preferredId);
  if (!state.documentId && documents.length) openDocument(documents[0].id);
  else if (!documents.some(doc => doc.id === state.documentId)) openDocument(documents[0]?.id);
}

async function openDocument(id) {
  if (!id) {
    state.documentId = null;
    el("titleInput").value = "Untitled document";
    el("editor").innerHTML = "<p><br></p>";
    el("shareButton").disabled = true;
    return;
  }
  const doc = await api(`/api/documents/${id}`);
  state.documentId = doc.id;
  el("titleInput").value = doc.title;
  el("editor").innerHTML = doc.content;
  el("shareButton").disabled = doc.relation !== "owned";
  el("deleteDocument").disabled = doc.relation !== "owned";
  el("documentList").querySelectorAll(".document-item").forEach(button =>
    button.classList.toggle("active", button.dataset.id === id));
  state.dirty = false;
  el("saveStatus").textContent = "Saved";
}

function scheduleSave() {
  state.dirty = true;
  el("saveStatus").textContent = "Unsaved changes";
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(saveDocument, 650);
}

async function saveDocument() {
  if (!state.documentId) return;
  try {
    await api(`/api/documents/${state.documentId}`, {
      method: "PUT",
      body: JSON.stringify({ title: el("titleInput").value, content: el("editor").innerHTML })
    });
    state.dirty = false;
    el("saveStatus").textContent = "Saved";
    // Refresh only the document list. Reopening the editor would replace
    // innerHTML and reset the user's caret after every Enter or autosave.
    await loadDocuments();
  } catch (error) {
    el("saveStatus").textContent = "Could not save";
    toast(error.message);
  }
}

function bindEvents() {
  el("accountButton").addEventListener("click", async () => {
    if (!window.confirm("Sign out of Shared Document Editor?")) return;
    await api("/api/auth/logout", { method: "POST" });
    state.user = null;
    state.documentId = null;
    openAuth("login");
  });
  el("newDocument").addEventListener("click", async () => {
    const doc = await api("/api/documents", { method: "POST" });
    await loadDocuments(doc.id);
  });
  el("titleInput").addEventListener("input", scheduleSave);
  el("editor").addEventListener("input", scheduleSave);
  el("editor").addEventListener("paste", event => {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    scheduleSave();
  });
  el("editor").addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      clearTimeout(state.saveTimer);
      saveDocument();
    }
  });
  el("titleInput").addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      clearTimeout(state.saveTimer);
      saveDocument();
    }
  });
  el("textColor").addEventListener("input", event => {
    document.execCommand("foreColor", false, event.target.value);
    scheduleSave();
  });
  el("highlightColor").addEventListener("input", event => {
    document.execCommand("hiliteColor", false, event.target.value);
    scheduleSave();
  });
  el("fontSize").addEventListener("change", event => {
    if (!event.target.value) return;
    const size = `${event.target.value}pt`;
    const selection = window.getSelection();
    if (selection && selection.rangeCount) {
      const range = selection.getRangeAt(0);
      if (!range.collapsed) {
        const span = document.createElement("span");
        span.style.fontSize = size;
        try {
          range.surroundContents(span);
        } catch {
          span.appendChild(range.extractContents());
          range.insertNode(span);
        }
        range.selectNodeContents(span);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        const span = document.createElement("span");
        span.style.fontSize = size;
        span.appendChild(document.createTextNode("\u200B"));
        range.insertNode(span);
        range.setStartAfter(span);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
    el("editor").focus();
    scheduleSave();
  });
  el("listStyle").addEventListener("change", event => {
    const style = event.target.value;
    if (!style) return;
    const selection = window.getSelection();
    let list = null;
    if (selection && selection.rangeCount) {
      const anchor = selection.anchorNode;
      if (anchor) {
        const container = anchor.nodeType === Node.TEXT_NODE
          ? anchor.parentElement
          : anchor;
        list = container?.closest("ul,ol");
      }
    }
    if (!list) {
      list = el("editor").querySelector("ul:last-of-type, ol:last-of-type");
    }
    if (!list) {
      document.execCommand(style === "decimal" || style.includes("alpha") || style.includes("roman")
        ? "insertOrderedList"
        : "insertUnorderedList", false);
      list = container.closest("ul,ol");
    }
    if (list) list.style.listStyleType = style;
    el("editor").focus();
    scheduleSave();
  });
  el("printDocument").addEventListener("click", () => window.print());
  el("deleteDocument").addEventListener("click", async () => {
    if (!state.documentId) return;
    if (!window.confirm("Delete this document permanently?")) return;
    try {
      await api(`/api/documents/${state.documentId}`, { method: "DELETE" });
      state.documentId = null;
      state.dirty = false;
      await loadDocuments();
      toast("Document deleted");
    } catch (error) { toast(error.message); }
  });
  document.querySelectorAll("[data-command]").forEach(button =>
    button.addEventListener("mousedown", event => {
      event.preventDefault();
      document.execCommand(button.dataset.command, false);
      el("editor").focus();
      scheduleSave();
    }));
  el("formatBlock").addEventListener("change", event => {
    document.execCommand("formatBlock", false, event.target.value);
    el("editor").focus();
    scheduleSave();
  });
  el("shareButton").addEventListener("click", () => {
    el("shareError").textContent = "";
    el("shareEmail").value = "";
    el("shareDialog").showModal();
  });
  el("cancelShare").addEventListener("click", () => {
    el("shareEmail").value = "";
    el("shareError").textContent = "";
    el("shareDialog").close();
  });
  el("shareDialog").addEventListener("cancel", () => {
    el("shareEmail").value = "";
    el("shareError").textContent = "";
  });
  el("shareForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (event.submitter?.value === "cancel") return el("shareDialog").close();
    try {
      await api("/api/share", { method: "POST", body: JSON.stringify({
        documentId: state.documentId, email: el("shareEmail").value
      }) });
      el("shareEmail").value = "";
      el("shareDialog").close();
      toast("Document shared");
    } catch (error) { el("shareError").textContent = error.message; }
  });
  el("fileInput").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    const isTxt = /\.txt$/i.test(file.name);
    const isDocx = /\.docx$/i.test(file.name);
    if (!isTxt && !isDocx) return toast("Choose a .txt or .docx file");
    const maxSize = isDocx ? 5_000_000 : 1_000_000;
    if (file.size > maxSize) return toast(isDocx ? "Choose a DOCX file under 5 MB" : "Choose a text file under 1 MB");
    const title = file.name.replace(/\.(txt|docx)$/i, "");
    let body;
    try {
      if (isTxt) {
        body = { title, content: await file.text(), importType: "text" };
      } else {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 8192) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
        }
        body = {
          title,
          content: btoa(binary),
          importType: "docx",
          encoding: "base64"
        };
      }
      const doc = await api("/api/import", { method: "POST", body: JSON.stringify(body) });
      await loadDocuments(doc.id);
      toast("File imported");
    } catch (error) { toast(error.message); }
    event.target.value = "";
  });
  window.addEventListener("beforeunload", () => { if (state.dirty) saveDocument(); });
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

init().catch(error => toast(error.message));
