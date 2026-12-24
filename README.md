CampusOS 5.0
Your Academic World. One System.

Created by Mohammed Waseem A. CampusOS is a full-stack academic workspace combining campus administration, document-grounded study assistance and career preparation. This is the final feature release of the student portfolio project, not a production-certified university service.
Features
- Academic dashboard, timetable, attendance, grades, assignments and calendar.
- Student, faculty, placement officer, department head and administrator demo roles.
- Local note retrieval and optional OpenRouter AI; PDF/TXT analysis across up to ten documents, page references, revision summaries and exam-answer modes.
- Streaming academic tutor, optional browser chat history, model selection, microphone dictation and read-aloud (browser dependent).
- Practice question papers, revision notes, resume review and interview preparation.
- Focus timer, deadline queue, self-marked practice and manual mind maps.
Architecture
React + TypeScript + Vite → FastAPI → SQLite (local demo records). The backend optionally calls OpenRouter after cloud consent. The browser never needs the API key. The launcher starts the API and development interface on loopback. Demo records are fictional.
Run locally
Requirements: Python 3.10+ (3.12 recommended), Node.js 22.12+ and npm. Internet is required for initial dependency installation and cloud AI.
1. Extract this archive into a new folder and open a terminal there.
2. Copy .env.example to .env and replace the placeholder with your own key, or leave cloud settings blank for local tools.
3. Run python3 run.py --studio and open the printed URL.
4. Choose Try demo and a role. Stop with Ctrl+C.
The archive contains editable source, not a prebuilt frontend. To build: cd web && npm ci && npm run build. To test the backend: python3 run.py --test.
Privacy and limitations
Do not commit .env, databases, private notes or personal records. Cloud study sends selected passages; tutor sends conversation messages only after consent. Browser speech recognition may use an external service. AI answers may be incorrect; verify against notes. Scanned PDFs are not supported without text extraction. Practice scores and mind maps are session-only. The manifest does not provide full offline operation. No push notifications or production security audit are included. Do not expose the demo publicly with real student data.
Verification
11 existing backend tests passed in the release environment, including mocked cloud requests, authentication, role access, attendance, coursework and document extraction. Frontend compilation, live cloud streaming and browser features are not independently verified. See release/ for test output, acceptance checklist, demo script and portfolio copy. GitHub Actions is configured to run backend tests and the frontend build when pushed.
Project structure
- server/: FastAPI, persistence and study services
- web/: React interface and Vite configuration
- tests/: backend regression tests
- release/: release and presentation materials
- THIRD-PARTY-NOTICES.txt: dependency notices
No license for the project itself has been selected; do not assume permission to redistribute beyond the owner's intended use.
