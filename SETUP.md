# CampusOS configuration and handoff

**Project credit — Mohammed Waseem A**

## Local settings

The included demo works with no .env file. It uses SQLite in demo.sqlite3. Startup creates the schema and sample data once. Your edits persist between sessions. For a fresh demo, stop the server and move demo.sqlite3 to a backup location outside this project. Do the same for any files with the same name and a -wal or -shm suffix. The next start will create a fresh database. Sample dates are relative to the first launch in India.

To customize settings, copy .env.example to .env beside run.py. Use VS Code's file explorer to make the copy. Restart the server after changes. Keep secrets in that local file or in the environment of your private server. Never paste a real key into React code, a public repository, a screenshot or a support message.

## Optional model connection

Supply both OPENROUTER_API_KEY and OPENROUTER_MODEL in .env. Use a chat model identifier available to your account. Restart, open Study room and enable the cloud checkbox for a request. The assistant sends your question and up to five short note passages. Your campus calculations, attendance and account credentials are separate. Review your account's cost and privacy settings before use. The supplied tests mock the provider. They do not spend credits.

Source files are server/study.py and web/src/Study.tsx. Local mode selects matching text, samples passages for summaries, creates cloze exercises and generates a simple plan. It does not run a language model. Cloud answers may make mistakes. A supplied page reference identifies the source passage, without guaranteeing that a generated claim is supported by that passage.

## Private rehearsal with different accounts

1. Set DEMO_MODE=false, ADMIN_EMAIL to an address you control and ADMIN_PASSWORD to a new password of at least 12 characters. Use a new, unused local campus.sqlite3 database or a fresh isolated PostgreSQL schema. Keep COOKIE_SECURE=false only while using local HTTP.
2. Restart and sign in as administrator. For local password authentication the administrator row is created on first startup only. Editing the password setting later does not change an existing account.
3. Register a second account as a student. In Accounts, the administrator can promote it to faculty, HOD or placement officer. Sign in again to use its new role. HOD can record the student's CGPA under Department.
4. Local accounts have no email verification or recovery workflow. Do not use actual student data. The private rehearsal still uses a single shared department and allows self-registration.

## PostgreSQL and Supabase

These connections are optional and independent. Use a new database when switching authentication systems.

- **PostgreSQL storage.** Set DATABASE_URL to a connection URI for your development database. For hosted testing use a protected TLS connection and a private database role that can create and use the campus schema. Set DEMO_MODE=false. Run `py run.py --postgres` or `python3 run.py --postgres` once to install the optional driver. The Docker image already includes it. The tables are created by server/store.py. Do not expose the campus schema using a public data API.
- **Supabase Auth.** Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY together. Use the project's publishable key. Enable email confirmation, set ADMIN_EMAIL to a verified address you control and leave ADMIN_PASSWORD blank. Sign up and confirm that email before signing in. The service associates the verified account with a local role and creates a separate eight-hour CampusOS session. Role and account changes in CampusOS end those local sessions. Supabase-side changes are not continuously synchronized.
- **Separate concerns.** Supabase Auth alone still uses the configured local database. PostgreSQL alone still uses password login if Supabase Auth values are empty. Leaving both blank keeps the demo independent of external services.

## Deployment rehearsal

The included Dockerfile compiles the web project, installs the Python packages and serves the web assets and API from one origin. The Docker configuration defaults to private mode. Supply secrets at runtime. Keep the .env file out of the image and repository. The run.py launcher is for local development only.

For a local container rehearsal, configure a fresh private test database reachable by the container. Set DEMO_MODE=false and use the appropriate admin settings in .env. Keep the host binding on loopback.

```sh
docker build -t campusos .
docker run --rm --env-file .env -e DEMO_MODE=false -e COOKIE_SECURE=false -p 127.0.0.1:8000:8000 campusos
```

For a separate hosted rehearsal use HTTPS, COOKIE_SECURE=true, DEMO_MODE=false, a persistent database and restricted access. The default SQLite file inside a disposable container is temporary. No cloud resources or deployments are included. A static upload of web/dist alone cannot provide login or data storage.

Before a real campus pilot, get institutional permission and review data handling. Add invitation-only onboarding, session revocation tied to the identity provider, course-specific staff access, rate limits, upload isolation and resource quotas, audit records, reliable backups and a retention policy. Check accessibility and performance on the devices you intend to support. A QR code can be shared, so treat this feature as a demonstration of the workflow.

## Testing and debugging

- Run `py run.py --test` or `python3 run.py --test`. Tests use a new temporary SQLite database. The intentionally corrupted PDF test can produce parser warnings.
- Run `npm run typecheck` and `npm run build` from web after `npm ci`. GitHub Actions is configured to run backend tests and rebuild the frontend if you choose to push this repository.
- At [the API documentation](http://127.0.0.1:8000/docs) you can inspect endpoints. Requests that write data require the X-Campus header set to 1. The React client does this automatically.
- **The page still shows yesterday's changes.** The normal launcher serves web/dist. Rebuild after editing, or use the two-terminal dev workflow in README.md.
- **Sign-in returns to the login screen.** Use the same browser hostname consistently. For local HTTP make sure COOKIE_SECURE is false.
- **Port 8000 is occupied.** Stop the previous local server. For a different demo port set the PORT environment variable in your terminal before running the launcher. The --studio launcher forwards requests to the port it selects. With a separate manual Vite command, the proxy uses port 8000 unless CAMPUS_API_PORT is set.
- **An API key is missing.** All features except cloud generation work without one. Local notes and rule-based questions stay available.

## Reference links

- [OpenRouter chat completions](https://openrouter.ai/docs/api/api-reference/chat/create-a-chat-completion)
- [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords)
- [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)
