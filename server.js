const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const mammoth = require("mammoth");

const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_FILE = process.env.AJAIA_DATA_FILE || path.join(__dirname, "data.json");
const sessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(password, salt, 100_000, 64, "sha512").toString("hex");
  return { salt, hash };
}

const seededUsers = [
  { id: "saba", name: "Saba Noreen", email: "saba79565noreen@gmail.com", credentials: hashPassword("password123") },
  { id: "maya", name: "Maya Chen", email: "maya.chen@example.com", credentials: hashPassword("password123") },
  { id: "liam", name: "Liam Patel", email: "liam.patel@example.com", credentials: hashPassword("password123") }
];

const defaultData = {
  users: seededUsers,
  documents: [
    {
      id: "welcome",
      title: "Welcome to Shared Document Editor",
      content: "<h1>Welcome to Shared Document Editor</h1><p>Create, format, upload, and share documents with your team.</p><ul><li>Choose a document from the sidebar</li><li>Edit and save your work</li><li>Share with Maya or Liam</li></ul>",
      ownerId: "saba",
      sharedWith: [],
      updatedAt: "2026-12-23T18:30:00.000Z"
    }
  ]
};

function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2));
  }
  const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  let changed = false;
  for (const seeded of seededUsers) {
    const existing = data.users.find(user => user.id === seeded.id);
    if (existing && !existing.credentials) {
      existing.credentials = seeded.credentials;
      changed = true;
    }
  }
  if (changed) writeData(data);
  return data;
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function json(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 2_000_000) reject(new Error("Request too large"));
    });
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); } catch { reject(new Error("Invalid JSON")); }
    });
  });
}

function currentUser(req) {
  const cookie = req.headers.cookie || "";
  const tokenMatch = cookie.match(/(?:^|;\s*)session=([^;]+)/);
  if (!tokenMatch) return null;
  const userId = sessions.get(decodeURIComponent(tokenMatch[1]));
  if (!userId) return null;
  const data = readData();
  return data.users.find(user => user.id === userId) || null;
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function setSession(res, userId) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, userId);
  res.setHeader("Set-Cookie", `session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`);
}

function visibleDocuments(data, userId) {
  return data.documents
    .filter(doc => doc.ownerId === userId || doc.sharedWith.includes(userId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function textToHtml(text) {
  return String(text).split(/\r?\n/).map(line => line.trim()
    ? `<p>${escapeHtml(line)}</p>`
    : "<p><br></p>").join("");
}

function sanitizeDocumentHtml(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(["']).*?\1/gi, "")
    .replace(/\s(?:href|src)\s*=\s*(["'])javascript:[\s\S]*?\1/gi, "")
    .replace(/<(?:iframe|object|embed|form|input|button)[^>]*>[\s\S]*?(?:<\/(?:iframe|object|embed|form|input|button)>|$)/gi, "");
}

function sendStatic(req, res) {
  const url = new URL(req.url, "http://localhost");
  let relative = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
  const filePath = path.resolve(PUBLIC_DIR, relative);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return json(res, 403, { error: "Forbidden" });
  fs.readFile(filePath, (error, content) => {
    if (error) return json(res, 404, { error: "Not found" });
    const type = filePath.endsWith(".css") ? "text/css"
      : filePath.endsWith(".js") ? "text/javascript"
      : "text/html";
    res.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
    res.end(content);
  });
}

async function handleApi(req, res) {
  const url = new URL(req.url, "http://localhost");
  const parts = url.pathname.split("/").filter(Boolean);
  const user = currentUser(req);

  if (req.method === "POST" && url.pathname === "/api/auth/signup") {
    const body = await readJson(req);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2) return json(res, 400, { error: "Name must be at least 2 characters" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { error: "Enter a valid email" });
    if (password.length < 8) return json(res, 400, { error: "Password must be at least 8 characters" });
    const data = readData();
    if (data.users.some(item => item.email.toLowerCase() === email)) {
      return json(res, 409, { error: "An account with this email already exists" });
    }
    const created = {
      id: crypto.randomUUID(),
      name,
      email,
      credentials: hashPassword(password)
    };
    data.users.push(created);
    writeData(data);
    setSession(res, created.id);
    return json(res, 201, { user: publicUser(created) });
  }

  if (req.method === "POST" && url.pathname === "/api/auth/login") {
    const body = await readJson(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const data = readData();
    const found = data.users.find(item => item.email.toLowerCase() === email);
    if (!found || !found.credentials) return json(res, 401, { error: "Invalid email or password" });
    const candidate = crypto.pbkdf2Sync(password, found.credentials.salt, 100_000, 64, "sha512").toString("hex");
    if (!crypto.timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(found.credentials.hash, "hex"))) {
      return json(res, 401, { error: "Invalid email or password" });
    }
    setSession(res, found.id);
    return json(res, 200, { user: publicUser(found) });
  }

  if (req.method === "POST" && url.pathname === "/api/auth/logout") {
    const cookie = req.headers.cookie || "";
    const tokenMatch = cookie.match(/(?:^|;\s*)session=([^;]+)/);
    if (tokenMatch) sessions.delete(decodeURIComponent(tokenMatch[1]));
    res.setHeader("Set-Cookie", "session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
    return json(res, 200, { user: null });
  }

  if (url.pathname === "/api/session") {
    return json(res, 200, { user: user ? publicUser(user) : null });
  }

  if (!user) return json(res, 401, { error: "Please sign in" });

  if (req.method === "GET" && url.pathname === "/api/users") {
    return json(res, 200, { users: readData().users.map(publicUser) });
  }

  if (req.method === "GET" && url.pathname === "/api/documents") {
    const data = readData();
    const documents = visibleDocuments(data, user.id).map(doc => ({
      ...doc,
      relation: doc.ownerId === user.id ? "owned" : "shared"
    }));
    return json(res, 200, { documents });
  }

  if (req.method === "POST" && url.pathname === "/api/documents") {
    const data = readData();
    const now = new Date().toISOString();
    const doc = {
      id: crypto.randomUUID(),
      title: "Untitled document",
      content: "<p><br></p>",
      ownerId: user.id,
      sharedWith: [],
      updatedAt: now
    };
    data.documents.push(doc);
    writeData(data);
    return json(res, 201, { ...doc, relation: "owned" });
  }

  if (parts[1] === "documents" && parts.length === 3) {
    const data = readData();
    const doc = data.documents.find(item => item.id === parts[2]);
    if (!doc) return json(res, 404, { error: "Document not found" });
    if (doc.ownerId !== user.id && !doc.sharedWith.includes(user.id)) {
      return json(res, 403, { error: "Access denied" });
    }

    if (req.method === "GET") {
      return json(res, 200, { ...doc, relation: doc.ownerId === user.id ? "owned" : "shared" });
    }

    if (req.method === "PUT") {
      const body = await readJson(req);
      if (body.title !== undefined) {
        if (!String(body.title).trim()) return json(res, 400, { error: "Title is required" });
        doc.title = String(body.title).trim().slice(0, 160);
      }
      if (body.content !== undefined) doc.content = sanitizeDocumentHtml(body.content).slice(0, 500_000);
      doc.updatedAt = new Date().toISOString();
      writeData(data);
      return json(res, 200, { ...doc, relation: doc.ownerId === user.id ? "owned" : "shared" });
    }

    if (req.method === "DELETE") {
      if (doc.ownerId !== user.id) return json(res, 403, { error: "Only the owner can delete" });
      data.documents = data.documents.filter(item => item.id !== doc.id);
      writeData(data);
      return json(res, 200, { deleted: true, id: doc.id });
    }
  }

  if (req.method === "POST" && url.pathname === "/api/share") {
    const body = await readJson(req);
    const data = readData();
    const doc = data.documents.find(item => item.id === body.documentId);
    if (!doc) return json(res, 404, { error: "Document not found" });
    if (doc.ownerId !== user.id) return json(res, 403, { error: "Only the owner can share" });
    const target = data.users.find(item => item.email.toLowerCase() === String(body.email || "").trim().toLowerCase());
    if (!target) return json(res, 404, { error: "No seeded user found with that email" });
    if (target.id === doc.ownerId) return json(res, 400, { error: "You cannot share with yourself" });
    if (!doc.sharedWith.includes(target.id)) doc.sharedWith.push(target.id);
    writeData(data);
    return json(res, 200, { sharedWith: doc.sharedWith });
  }

  if (req.method === "POST" && url.pathname === "/api/import") {
    const body = await readJson(req);
    const title = String(body.title || "Imported document").trim().slice(0, 160);
    let content;
    if (body.importType === "docx" && body.encoding === "base64") {
      let docxBuffer;
      try { docxBuffer = Buffer.from(String(body.content || ""), "base64"); }
      catch { return json(res, 400, { error: "Invalid DOCX file" }); }
      if (!docxBuffer.length) return json(res, 400, { error: "File is empty" });
      if (docxBuffer.length > 5_000_000) return json(res, 400, { error: "DOCX file exceeds 5 MB" });
      try {
        const converted = await mammoth.convertToHtml({ buffer: docxBuffer });
        content = sanitizeDocumentHtml(converted.value);
      } catch {
        return json(res, 400, { error: "Could not read this DOCX file" });
      }
    } else {
      if (!String(body.content || "").trim()) return json(res, 400, { error: "File is empty" });
      content = textToHtml(body.content);
    }
    if (!String(content || "").trim()) return json(res, 400, { error: "File is empty" });
    const data = readData();
    const doc = {
      id: crypto.randomUUID(),
      title,
      content,
      ownerId: user.id,
      sharedWith: [],
      updatedAt: new Date().toISOString()
    };
    data.documents.push(doc);
    writeData(data);
    return json(res, 201, { ...doc, relation: "owned" });
  }

  return json(res, 404, { error: "Endpoint not found" });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url.startsWith("/api/")) await handleApi(req, res);
    else sendStatic(req, res);
  } catch (error) {
    json(res, 500, { error: error.message || "Unexpected server error" });
  }
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  server.listen(port, () => console.log(`Shared Document Editor listening on http://localhost:${port}`));
}

module.exports = { server, readData, visibleDocuments, textToHtml, sanitizeDocumentHtml };
