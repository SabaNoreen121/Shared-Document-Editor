# Submission

## Included
- Complete source code
- [README.md](README.md) with local setup and deployment notes
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [AI_WORKFLOW.md](AI_WORKFLOW.md)
- Automated tests in `test/server.test.js`
- Seeded account instructions

## Working
- Signup/login/logout with HTTP-only session cookies
- Seeded account credentials for sharing review
- Create and open documents
- Rename and autosave documents
- Rich-text formatting
- Undo/redo, text colors, highlight, text styles, alignment, indentation, and clear formatting
- Ctrl+S save and native copy, select-all, Enter, Backspace, and Delete behavior
- Print/PDF toolbar action
- Delete owned documents
- `.txt` and `.docx` import
- Refresh persistence
- Seeded user switching
- Owner/shared document distinction
- Sharing a document by seeded user email

## Incomplete / not included
- Live product: https://shared-document-editor-r835.onrender.com/
- No public walkthrough video URL was available in this environment.
- Real-time collaboration, comments, version history, role-based permissions, and Google OAuth were intentionally deprioritized.
- The free Render deployment may return 502 or lose local JSON data after restart until a persistent disk or hosted database is configured.

## Reviewer accounts
- Saba Noreen: `saba79565noreen@gmail.com` / `password123`
- Maya Chen: `maya.chen@example.com` / `password123`
- Liam Patel: `liam.patel@example.com` / `password123`

## Sharing demo
1. Sign in as Saba.
2. Create or open a document.
3. Click **Share** and enter `maya.chen@example.com`.
4. Sign out and sign in as Maya.
5. Open the document under **Shared with you**.

## Next 2-4 hours
I would use SQLite/Postgres, add full integration tests for sharing permissions, server-side HTML sanitization, and add one export format.
