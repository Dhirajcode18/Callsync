# CallSync database

The React frontend calls HTTP endpoints on the Next.js API server, which uses the PostgreSQL connection pool in `src/lib/db/pool.ts`. Sign-in uses scrypt password hashes and an HTTP-only cookie backed by `account_sessions`. Dashboard changes refresh every 30 seconds while the tab is visible.

## Local Windows setup

The dedicated PostgreSQL 16 cluster runs under %LOCALAPPDATA%\BusinessOS\pg16. This is separate from the default Windows service on port 5432. It does not automatically start at boot.

For a new installation only, with PostgreSQL 16 tools on PATH and no .env.local, run `powershell -File scripts/local-postgres.ps1 init`. This starts the cluster and creates the app role and database. Keep .env.local and the cluster administrator password file under LocalAppData private.

After a reboot, start the existing cluster with `powershell -File scripts/local-postgres.ps1 start`. Use the stop action to shut down that cluster.

In DBeaver or pgAdmin connect to 127.0.0.1, port 55432, database business_os, user business_os. The app password is the part between business_os: and @ in DATABASE_URL in .env.local. Never commit this file.

Run in PowerShell from the project root.

```powershell
npm.cmd run db:migrate
npm.cmd run dev
```

Open http://127.0.0.1:3000/signup and finish onboarding. Check /api/health for dbConnected. The optional local check `node scripts/check-postgres.mjs` creates a temporary workspace and removes its test records. Use only with local providers disabled.

The current migrations are in database/migrations. Files in supabase/ are legacy material. Do not apply the old seed. Existing browser-demo data and external accounts are not imported.

## Agent Studio knowledge library

Run `npm.cmd run db:migrate` and install the document readers with
`.\.venv\Scripts\python.exe -m pip install -r scripts/knowledge-requirements.txt`.
The Next.js server uses the project virtual environment by default. Set
`KNOWLEDGE_PYTHON` to use a different Python executable.

Open Agent Studio → Knowledge library. Preview and save public documents,
FAQ answers or one public HTTPS page. Website imports are snapshots. The
database stores extracted text, source metadata and a local sparse word and
phrase index. Files are limited to 5 MB, with no OCR for scanned pages.
Each source belongs to one account in one workspace.

Choose Edit → Knowledge base to link up to 12 sources. Save the draft and
publish updates to change the published selection. Editing a source changes
its contents for all versions already linked to it. Detach it from both
drafts and published versions before removing it.

Local simulation returns a matching passage without using a model. Paid
text and voice tests may send up to three excerpts per turn to Sarvam.
The local Python worker calls the API at 127.0.0.1 port 3000
using a short-lived grant scoped to the selected sources.

Run `.\.venv\Scripts\python.exe scripts/check_knowledge_extract.py` for parser
fixtures. With the local server running, `node scripts/check-knowledge.mjs`
checks temporary records and access controls. Neither check places calls.

## Production checklist

- Use a new managed PostgreSQL database. Configure DATABASE_URL only on the server, using the provider's recommended private connection or verified TLS. Keep demo mode disabled. Run npm ci, npm run build, npm run db:migrate once before release, then npm start.
- Configure backups and test recovery. Set REVOS_WEBHOOK_SECRET and configure each provider separately.
- This local setup uses the database owner. PostgreSQL owners normally bypass row-level security. The server query layer scopes user operations by workspace. Before onboarding real tenants, separate migration and runtime privileges, configure transaction-local app.account_id for restricted database roles and test tenant isolation including provider callbacks and cross-workspace references.
- Plan for email verification, account recovery, login throttling and external sign-in if needed. No email recovery or Google OAuth provider is configured.
- Never copy the laptop connection URL into cloud settings. A fresh migration creates empty tables. Use a separate reviewed export and restore for existing records.
