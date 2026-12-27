# Workspace agents

Open [All Agents](http://127.0.0.1:3000/agents) as the workspace Admin. Run `npm.cmd run db:migrate` once for an existing PostgreSQL installation. Migration 020 starts with zero counters. Old in-memory demo runs are excluded.

## First local run

1. Select a test contact and set CallSync Supervisor to Human-in-the-Loop.
2. Enter “Create follow-up task” and click Execute Goal.
3. Check the contact and approve. Confirm the task appears in CRM and the history shows one completed action. Rejecting a request leaves CRM unchanged.
4. Try “Show me all leads” for a count and a preview of up to 25 leads. “Audit overdue tasks” shows overdue tasks and deals idle for at least seven days.

Read-only reviews finish immediately. Human-in-the-Loop and Co-Pilot both hold changes for approval. Autonomous can change real records. Draft commands and payment links still need approval. Pause prevents new execution and blocks pending approvals until re-enabled. Each workspace has its own settings and history.

## What runs

- New leads trigger a welcome and follow-up proposal. Set REVOS_WEBHOOK_SECRET and send x-webhook-secret to allow authenticated automatic outreach. Without a production secret, proposals require review.
- Signed WhatsApp messages trigger a draft by default. Configure WHATSAPP_ORG_ID, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TOKEN, WHATSAPP_APP_SECRET and WHATSAPP_VERIFY_TOKEN for the linked workspace. Local queue entries are records only. Connecting later does not resend them. Check provider receipts in Inbox. Outbound free-form messages still depend on provider acceptance.
- JSON call status callbacks need CallSid, CallStatus, orgId and a linked contactId or leadId for callback tasks. Use x-webhook-secret matching TELEPHONY_WEBHOOK_SECRET in production. Send Transcript for text analysis. Call analysis and reviewed WhatsApp drafts can use GEMINI_API_KEY and GEMINI_MODEL. Without keys, local rules and templates apply.
- Run Support SLA Guardian to escalate overdue open tickets. Run Pipeline Deal Coach for a workspace audit. These two reviews are manual.
- With a selected customer, try “Move lead to Qualified”, “Draft WhatsApp reply: Thanks for contacting us” or “Generate payment link ₹500”. Razorpay requires RAZORPAY_ORG_ID, RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. Use test credentials first. Approved links appear in history without automatic SMS or email.

Set provider values in .env.local and restart the API. Only the matching workspace can use the configured WhatsApp sender and Razorpay account. The command parser supports specific operations. Use the contact selector to avoid ambiguity.

## Local verification

- `node --env-file=.env.local scripts/check-agent-fleet.cjs` tests the route handlers with transaction rollback. External requests are mocked.
- Add `--browser` to run the React page in headless Edge using an isolated store and the same handlers.
- `node --env-file=.env.local scripts/check-agent-http.mjs` requires both local servers. It creates a disposable workspace, races two approvals, checks the task count and removes the workspace.
- `npm.cmd run verify:backend` checks the offline demo, which simulates agent activity without provider calls.

The job runner uses process memory. Completed event keys persist in PostgreSQL, but an interrupted background job may require event replay. Check provider records before repeating any unconfirmed external request.
