# Callsync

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

## Sandbox releases and recovery email

GitHub Actions checks pushes to `sandbox` and `main`, and pull requests into `main`. Amplify Gen 3 runs the deployment independently. Its build runs the recovery configuration and mock tests before packaging Next.js.

1. Sign in with `aws login`. Use the callsync app in the correct AWS region. Check `aws amplifygen3 app get` and confirm the GitHub connection belongs to Dhirajcode18/Callsync.
2. In Amplify preview, set a separate sandbox DATABASE_URL secret with the account and platform reset migrations applied. Set WORKSPACE_PUBLIC_URL to the workspace HTTPS origin and PLATFORM_ADMIN_HOST to a different hostname without a scheme. Both domains must point to preview. Use the equivalent production settings only in production.
3. From the project root, run `node scripts/configure-amplify.mjs preview --connect --configure-mail`. The connect flag sets main as the production branch, pauses automatic production deployments and restricts preview to sandbox. Verify production triggers are disabled before pushing. Omit it when already connected. The mail flag copies only RESEND_API_KEY (as a secret) and INVITATION_FROM_EMAIL from the process or .env.local. Omit it if those settings already exist in Amplify. Use a sender verified by Resend.
4. Push sandbox. For an already pushed commit, push a new sandbox commit if no build started. Confirm the deployed commit matches GitHub and /api/health reports a connected database.
5. Test /platform/login?recover=1 on the admin host and /login?recover=1 on the workspace host with sandbox accounts. Check inbox delivery, new password sign-in, old session rejection and single-use links. Check the client portal returns to the correct organization.
6. After sandbox acceptance, configure production with `node scripts/configure-amplify.mjs production --configure-mail`. Merge the tested sandbox pull request into main to publish. Require reviewed pull requests and the verify check in GitHub branch rules to prevent direct pushes bypassing review.
