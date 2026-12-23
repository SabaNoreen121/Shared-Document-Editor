# 3-5 Minute Walkthrough Script

## 1. Introduction
Introduce Shared Document Editor and explain the core goal: a lightweight collaborative document workflow.

## 2. Authentication
Show account signup/login and seeded review accounts.

## 3. Document workflow
Create a document, rename it, enter text, press Enter, use undo/redo, apply Heading 1 and exact text sizes, add bold/italic/underline, and add bullets or numbering.

## 4. Import
Import a `.txt` or `.docx` file and open the imported document.

## 5. Sharing
Sign in as Saba, share a document with Maya, sign out, sign in as Maya, and show the document under **Shared with you**.

## 6. Persistence and engineering
Refresh the page and reopen the document. Explain that rich-text HTML is persisted and sharing is stored with owner/shared-user IDs.

## 7. Tradeoffs
Explain that the project intentionally deprioritized real-time collaboration, comments, version history, production Google OAuth, and a hosted database for the assessment timebox.

## 8. AI workflow
Explain that Copilot SDK accelerated scaffolding, routing, UI structure, tests, and documentation. Mention that generated authentication and caret behavior were reviewed and corrected, and that correctness was verified through tests and browser/API checks.
