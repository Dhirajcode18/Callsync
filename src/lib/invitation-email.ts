function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export function invitationEmail(organization: string, role: string, link: string) {
  const name = organization.replace(/\s+/g, " ").trim();
  const org = escapeHtml(name);
  const url = escapeHtml(link);
  const local = /(^|\.)localhost$|^127\.|^\[::1\]$/i.test(new URL(link).hostname.replace(/\.$/, ""));
  const note = local ? "Open this link on the computer running CallSync." : "";
  const subject = `Join ${name} on CallSync as ${role}`;
  const text = [
    `${name} invited you to join their CallSync workspace as ${role}.`,
    "Accept the invitation and set your password using this link:",
    link, note, "This link works once and expires in 7 days.",
    "If you don’t recognize this organization, you can ignore this invitation.",
  ].filter(Boolean).join("\n\n");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f4f5fa;font-family:Arial,sans-serif;color:#191b30">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#ffffff;border:1px solid #e4e6ef;border-radius:16px">
      <tr><td style="padding:28px 30px 22px;border-bottom:1px solid #eceef5;color:#4936da;font-size:22px;font-weight:bold">CallSync</td></tr>
      <tr><td style="padding:28px 30px;font-size:16px;line-height:1.55">
        <h1 style="margin:0 0 12px;font-size:25px;line-height:1.3;overflow-wrap:anywhere">Join ${org} on CallSync</h1>
        <p style="margin:0 0 22px;color:#505469"><strong>${org}</strong> invited you to their workspace as <strong>${escapeHtml(role)}</strong>. Accept your invitation to set your password and get started.</p>
        <table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#4936da" style="border-radius:8px">
          <a href="${url}" style="display:inline-block;padding:14px 24px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none">Accept invitation</a>
        </td></tr></table>
        <p style="font-size:13px;color:#62677c;margin:16px 0">This link works once and expires in 7 days.</p>
        ${note ? `<p style="font-size:14px;font-weight:bold">${note}</p>` : ""}
        <p style="margin:20px 0 6px;font-size:13px;color:#62677c">If the button doesn’t work, copy this link into your browser.</p>
        <a href="${url}" style="font-size:13px;word-break:break-all;color:#4936da">${url}</a>
      </td></tr>
      <tr><td style="padding:20px 30px;border-top:1px solid #eceef5;color:#62677c;font-size:13px;line-height:1.5">If you don’t recognize this organization, you can ignore this invitation.</td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return {subject, text, html};
}
