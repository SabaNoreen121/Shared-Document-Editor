# AI Workflow Note

## Tools used
- GitHub Copilot / Copilot SDK in VS Code
- Pylance and VS Code diagnostics
- Node built-in test runner
- Playwright browser verification

## Where AI helped
AI accelerated scaffolding, REST routing, rich-text UI structure, test setup, and README/submission documentation. It also provided a fast first pass on responsive layout and API error handling.

## Changed or rejected
I retained the dependency-free Node server but adjusted the API response shape and startup behavior after browser verification exposed an initialization mismatch. I added explicit HTML escaping for imported text and kept the authentication simulation intentional rather than pretending it was production authentication.

## Verification
- Ran `npm test` for document visibility and text-import escaping.
- Started the server and checked static and API HTTP responses.
- Used a browser to verify initial rendering, seeded users, and the document list.
- Will verify create/edit/share/import interactions end to end in the browser before final submission.
