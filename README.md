# Shared Document Editor

A lightweight collaborative document editor for the Ajaia LLC Full Stack Product Engineer assessment.

## Features
- Create, rename, edit, autosave, and reopen rich-text documents
- Bold, italic, underline, headings, bulleted lists, and numbered lists
- Undo/redo, strikethrough, subscript, superscript, font size, text/highlight colors
- Heading 1–6 styles and exact 8–72 point text sizes
- Word-style bullet choices and decimal, letter, and Roman numbered-list choices
- Left/center/right alignment, indentation, clear formatting, and print/PDF
- Native Ctrl+C, Ctrl+A, Enter, Backspace, Undo/Redo, and Ctrl+S save behavior
- Delete owned documents from the toolbar
- Import `.txt` files (maximum 1 MB) and `.docx` files (maximum 5 MB) as new editable documents
- Email/password signup and login with owned/shared document distinctions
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
Use email/password signup or these seeded review accounts:
- Saba Noreen: `saba79565noreen@gmail.com` / `password123`
- Maya Chen: `maya.chen@example.com` / `password123`
- Liam Patel: `liam.patel@example.com` / `password123`

To demonstrate sharing:
1. Sign in as Saba.
2. Click **Share** and enter `maya.chen@example.com`.
3. Sign out and sign in as Maya.
4. Confirm the document appears under **Shared with you**.

## Tests

```powershell
npm test
```

The Node test suite validates document visibility and safe text import conversion.

## Deployment

Live deployment: https://shared-document-editor-r835.onrender.com/

This app is a dependency-free Node server and can be deployed to any Node host. Set `PORT` from the host environment. For local persistence, `data.json` is used. Set `AJAIA_DATA_FILE` to a writable persistent path when deploying to a host with a mounted disk.

## Scope limits
- Import supports `.txt` and `.docx` only.
- Sharing grants read/write document access and does not implement roles or links.
- The current free Render deployment uses ephemeral local JSON storage unless a persistent disk or hosted database is configured.
