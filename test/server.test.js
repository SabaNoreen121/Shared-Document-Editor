const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("visibleDocuments distinguishes owned and shared documents", () => {
  const data = {
    users: [{ id: "a" }, { id: "b" }],
    documents: [
      { id: "1", ownerId: "a", sharedWith: [], updatedAt: "2026-01-01" },
      { id: "2", ownerId: "b", sharedWith: ["a"], updatedAt: "2026-01-02" },
      { id: "3", ownerId: "b", sharedWith: ["c"], updatedAt: "2026-01-03" }
    ]
  };
  const { visibleDocuments } = require("../server");
  assert.deepEqual(visibleDocuments(data, "a").map(doc => doc.id), ["2", "1"]);
});

test("textToHtml creates safe paragraphs and preserves line breaks", () => {
  const { textToHtml } = require("../server");
  assert.equal(textToHtml("Hello <team>\n\nWorld"), "<p>Hello &lt;team&gt;</p><p><br></p><p>World</p>");
});

test("sanitizeDocumentHtml removes scripts and event handlers", () => {
  const { sanitizeDocumentHtml } = require("../server");
  const sanitized = sanitizeDocumentHtml('<p onclick="alert(1)">Hello</p><script>alert(2)</script>');
  assert.equal(sanitized, "<p>Hello</p>");
});
