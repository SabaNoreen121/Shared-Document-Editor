const state = { userId: localStorage.getItem("ajaiaUser") || "saba", documentId: null, saveTimer: null, dirty: false };
const el = id => document.getElementById(id);

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", "x-user-id": state.userId, ...(options.headers || {}) }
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
  const { users } = await api("/api/users");
  el("userSelect").innerHTML = users.map(user =>
    `<option value="${user.id}" ${user.id === state.userId ? "selected" : ""}>${user.name}</option>`).join("");
  el("userSelect").addEventListener("change", async event => {
    state.userId = event.target.value;
    localStorage.setItem("ajaiaUser", state.userId);
    await loadDocuments();
  });
  await loadDocuments();
  bindEvents();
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
    if (event.target.value) document.execCommand("fontSize", false, event.target.value);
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
    if (file.size > 1_000_000) return toast("Choose a text file under 1 MB");
    const text = await file.text();
    const title = file.name.replace(/\.(txt|md)$/i, "");
    try {
      const doc = await api("/api/import", { method: "POST", body: JSON.stringify({ title, content: text }) });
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
