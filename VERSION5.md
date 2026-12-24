# CampusOS 5.0

Incremental upgrade from 4.0. Study Room now includes a focus timer, deadline-ordered local study queue, self-marked practice from pasted question|answer pairs, and a manual mind map builder. AI tutor includes browser-dependent microphone dictation (explicit permission and service warning) and read-aloud controls. Existing AI chat, document tools and role screens are retained. No new server dependencies.

Run `python3 run.py --studio` after copying your own .env locally. Keep your previous installation and database backed up. The existing 11 Python tests passed. Frontend dependency installation could not complete in the build environment; frontend compilation and browser microphone behavior are unverified. Full offline PWA, push notifications, new role portals, production security audit, generated handwritten images and deployment are not included. Practice scores and mind maps are session-only; the focus timer is independent of the practice module.
