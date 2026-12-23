# AI Workflow Note

## Tools used
- GitHub Copilot / Copilot SDK in VS Code
- Pylance and VS Code diagnostics
- Node built-in test runner
- Playwright browser verification
- Mammoth for DOCX-to-HTML conversion
- Neon for the hosted PostgreSQL design assessment

## Where AI helped
AI accelerated application scaffolding, REST routing, rich-text UI structure, authentication flow, DOCX import, test setup, and submission documentation. It also produced a first pass at responsive layout and API validation.

## Changed or rejected
I rejected the initial unprotected user-switching model and replaced it with password hashing and HTTP-only session cookies. I corrected the API's user response shape after browser verification exposed an initialization mismatch, moved saved editing away from editor reloading to preserve the caret, and made plain-text paste and Enter behavior native rather than implementing custom text editing logic.

I adjusted browser-generated formatting so text sizes use exact point values and Headings 1-6 are represented by semantic HTML elements. I kept JSON persistence only as a documented local fallback rather than treating it as hosted database reliability.

## Verification
- Ran the Node test suite for document visibility, text escaping, HTML sanitization, and DOCX conversion.
- Verified signup, login, logout, cookie sessions, document creation, sharing, and shared-document visibility through HTTP and browser tests.
- Created and reopened documents with headings and lists to confirm rich-text structure survived save and refresh.
- Verified Enter, Ctrl+S, undo, delete, DOCX import, and the Share dialog in a browser.
- Checked the deployed homepage and APIs on Render.
- Kept unverified live database changes separate; no credentials or secrets were committed.
