# Shared Document Editor

A lightweight collaborative document editor for the Ajaia LLC Full Stack Product Engineer assessment.

## Features
- Create, rename, edit, autosave, and reopen rich-text documents
- Bold, italic, underline, headings, bulleted lists, and numbered lists
- Undo/redo, strikethrough, subscript, superscript, font size, text/highlight colors
- Left/center/right alignment, indentation, clear formatting, and print/PDF
- Native Ctrl+C, Ctrl+A, Enter, Backspace, Undo/Redo, and Ctrl+S save behavior
- Delete owned documents from the toolbar
- Import `.txt` and `.md` files as new documents (maximum 1 MB)
- Simulated seeded-user login with owned/shared document distinctions
- Persistent JSON storage and document sharing
- Accessible document, toolbar, and sharing interactions

## Run locally

Prerequisites: Node.js 18 or newer.

```powershell
npm start
```

Open `http://localhost:3000`.

Optional environment variables:
- `PORT`: server port (default `3000`)
- `AJAIA_DATA_FILE`: absolute or relative JSON data path (default `data.json`)

For development with automatic server restarts:

```powershell
npm run dev
```

## Seeded accounts

The user selector in the top-right is a lightweight simulated account switcher:
- Saba Noreen: `saba79565noreen@gmail.com`
- Maya Chen: `maya.chen@example.com`
- Liam Patel: `liam.patel@example.com`

To demonstrate sharing:
1. Use Saba and create or open a document.
2. Click **Share** and enter `maya.chen@example.com`.
3. Switch to Maya in the user selector.
4. Confirm the document appears under **Shared with you**.

## Tests

```powershell
npm test
```

The Node test suite validates document visibility and safe text import conversion.

## Deployment

This app is a dependency-free Node server and can be deployed to any Node host. Set `PORT` from the host environment. Use a persistent disk and set `AJAIA_DATA_FILE` to a writable location for persistent storage. A service such as Render or Railway can run `npm start`.

## Scope limits
- Import supports `.txt` and `.md` only.
- Sharing grants read/write document access and does not implement roles or links.
- Data is persisted to local JSON, not a hosted database.
