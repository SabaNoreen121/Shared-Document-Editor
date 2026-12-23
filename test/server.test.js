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

test("mammoth converts a DOCX buffer to editable HTML", async () => {
  const JSZip = require("jszip");
  const mammoth = require("mammoth");
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file("_rels/.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Imported heading</w:t></w:r></w:p></w:body></w:document>');
  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  const converted = await mammoth.convertToHtml({ buffer });
  assert.match(converted.value, /Imported heading/);
});
