# Architecture Note

## Priorities
The implementation prioritizes a coherent end-to-end document workflow over broad feature coverage: create/edit/save, import, and owner/shared access with refresh persistence.

## Structure
- `server.js` is a dependency-free Node HTTP server with a small REST API and static-file server.
- `public/` contains the responsive editor UI. `contenteditable` preserves browser-rich-text structure and keeps the editor implementation lightweight.
- Keyboard behavior and paste handling remain native where possible, avoiding custom shortcuts for copy, cut, select-all, Enter, and Delete.
- `data.json` is the local persistence store. Document IDs, owner IDs, shared-user IDs, title, HTML content, and update time are persisted as JSON.
- Authentication uses PBKDF2 password hashing and HTTP-only session cookies.
- `test/` uses Node's built-in test runner, avoiding new runtime dependencies.

## Data model
The document model has `id`, `title`, `content`, `ownerId`, `sharedWith`, and `updatedAt`. A document is visible to its owner or a user ID in `sharedWith`.

## Tradeoffs
JSON storage is easy to inspect and deploy on a local or persistent disk, but it is not suitable for concurrent multi-process writes. Email/password accounts use PBKDF2 hashing and HTTP-only session cookies. Rich-text HTML is intentionally limited to browser-editor output and text import is HTML-escaped before rendering.

## Next 2-4 hours
With more time, I would add API integration tests for create/share permissions, move persistence to SQLite or Postgres, add server-side HTML sanitization, and add export/Markdown support.
