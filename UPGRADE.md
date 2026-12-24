# CampusOS 3.0 — source upgrade

Extract into a NEW folder. Existing database and .env are not included. To retain your own data, stop the old app and copy its .env and database locally into the new project root (never upload them). Run `python3 run.py --studio` from the new root. This installs dependencies and serves the updated source. For production, run `cd web && npm ci && npm run build` then `cd .. && python3 run.py`.

Cloud consent remains opt-in. General chat streams via OpenRouter; note answers are non-streaming. Model choices are server default and free router. Chat saving is optional and browser-local; clear it on shared devices. Cross-document search covers the first ten library documents and retrieves five passages; citations use combined page indices with original document/page labels. Attendance estimates assume consecutive present classes. Quiz cards require valid provider JSON; otherwise the raw response is shown. Existing local study tools remain available. Exam answer modes require cloud consent. Study plans are generated from notes, not automatically synchronized to deadlines.

Validation: original Python unittest suite passed (11 tests). Frontend build could not be verified in the packaging environment because npm dependency cache was incomplete. Live OpenRouter streaming was not tested. No bundled dist is supplied to avoid serving stale UI.
