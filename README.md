# CallSync

The frontend is a React single-page app built with Vite and React Router. React pages live in `src/frontend/pages`, and shared UI lives in `src/components`. Next.js runs the HTTP API and serves the compiled React app in production. PostgreSQL is accessed from the API server.

## Local development

Use Node.js 20.19 or newer. For a new Windows PostgreSQL instance, follow [PostgreSQL setup](POSTGRESQL.md) before creating any environment file. The initialization script creates a private `.env.local`. For an existing database, copy `.env.example` to `.env.local` only if it does not already exist, set `DATABASE_URL`, and run `npm.cmd run db:migrate` after installing dependencies. Leave unused provider keys blank.

Keep real credentials out of Git. See [Workspace agents](AGENT_FLEET.md) for provider configuration and local tests.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Vite serves the frontend on port 3000 and proxies `/api` to the local API server on port 3001. Open [http://127.0.0.1:3000/api/health](http://127.0.0.1:3000/api/health) to check the API and database. For separate terminals, use `npm.cmd run dev:api` and `npm.cmd run dev:frontend`.

See [PostgreSQL setup](POSTGRESQL.md) for migrations, DBeaver connection details, and deployment configuration.

## Invitation email

For a local test without a domain, set `RESEND_API_KEY` and `RESEND_TEST_RECIPIENT_EMAIL` in `.env.local`. Use the email address registered with Resend as the test recipient. Leave `WORKSPACE_PUBLIC_URL` empty to use `http://127.0.0.1:3000`. Restart the API, invite that address, and open the emailed link on the computer running CallSync. If the address already has a CallSync account, use an account-free test database for invitation acceptance.

Set `RESEND_API_KEY`, `INVITATION_FROM_EMAIL`, and `WORKSPACE_PUBLIC_URL` in `.env.local` for local development or in the deployment's server environment. The From address must use a domain verified in Resend. Set the workspace URL to the public HTTPS origin where recipients can open `/invite/...`. Restart the API after changing its environment.

CallSync submits onboarding and account invitations by email. The recipient clicks **Accept invitation**, chooses a password, then signs in. The app shows the provider submission result and keeps the invitation link available for manual sharing if email cannot be sent.

Workspace and client accounts use the same email settings for **Forgot password?**. Run `npm.cmd run db:migrate` to install the reset-token table. The emailed link expires after 30 minutes and signs out existing sessions when used.

## Production

```powershell
npm.cmd run build
npm.cmd start
```

The build writes the React app to `frontend-dist` before building the API server. Deploy the compiled frontend with the server. Both the app and its API use the same origin, including authentication cookies and shared links.
