import { connection, NextResponse } from "next/server";
import { AuthError, verifySession } from "@/lib/auth/session";
import { managerWorkspace } from "@/lib/auth/manager-team";

import { createPostgresServerClient, configured } from "@/lib/db/server";

export async function GET() {
  await connection();
  if (!configured()) {
    return NextResponse.json({ mode: "demo" });
  }

  try {
    const session = await verifySession();
    if (session.role === "manager") {
      return NextResponse.json({mode:"postgres",session,data:await managerWorkspace(session)},
        {headers:{"Cache-Control":"private, no-store"}});
    }
    const client = (await createPostgresServerClient());
    if (!client) {
      return NextResponse.json({ mode: "demo" });
    }

    const orgId = session.orgId;
    const results = await Promise.all([
      client.from("organizations").select("*").eq("id", orgId).maybeSingle(),
      client.from("users").select("*").eq("org_id", orgId).order("created_at", { ascending: true }),
      client.from("user_groups").select("*").eq("org_id", orgId),
      client.from("user_group_members").select("*").eq("org_id", orgId),
      client.from("segments").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("contacts").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("lead_stages").select("*").eq("org_id", orgId).order("sort_order", { ascending: true }),
      client.from("leads").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("products").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("did_numbers").select("*").eq("org_id", orgId),
      client.from("ivr_flows").select("*").eq("org_id", orgId),
      client.from("blocked_numbers").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("calls").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("message_templates").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("messages").select("*").eq("org_id", orgId).order("created_at", { ascending: true }),
      client.from("tasks").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("tickets").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("campaigns").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("digital_assets").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("workflows").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
      client.from("import_logs").select("*").eq("org_id", orgId).order("created_at", { ascending: false }),
    ]);
    if(results.some(result=>result.error)) throw Error("Workspace query failed");
    const [
      orgRes,
      usersRes,
      groupsRes,
      membersRes,
      segmentsRes,
      contactsRes,
      stagesRes,
      leadsRes,
      productsRes,
      didsRes,
      ivrRes,
      blockedRes,
      callsRes,
      templatesRes,
      messagesRes,
      tasksRes,
      ticketsRes,
      campaignsRes,
      assetsRes,
      workflowsRes,
      importsRes,
    ] = results;

    const memberRows = (membersRes.data || []) as Array<{ group_id: string; user_id: string }>;
    const userGroups = (groupsRes.data || []).map((g: Record<string, unknown>) => ({
      ...g,
      member_ids: memberRows.filter((m) => m.group_id === g.id).map((m) => m.user_id),
    }));

    return NextResponse.json({
      mode: "postgres",
      session,
      data: {
        organization: orgRes.data || null,
        agents: usersRes.data || [],
        userGroups,
        segments: segmentsRes.data || [],
        contacts: contactsRes.data || [],
        leadStages: stagesRes.data || [],
        leads: leadsRes.data || [],
        products: productsRes.data || [],
        dids: didsRes.data || [],
        ivrFlows: ivrRes.data || [],
        blockedNumbers: blockedRes.data || [],
        calls: callsRes.data || [],
        templates: templatesRes.data || [],
        messages: messagesRes.data || [],
        tasks: tasksRes.data || [],
        tickets: ticketsRes.data || [],
        campaigns: campaignsRes.data || [],
        digitalAssets: assetsRes.data || [],
        workflows: workflowsRes.data || [],
        importLogs: importsRes.data || [],
      },
    });
  } catch (err) {
    return NextResponse.json({error:"Workspace unavailable"},{status:err instanceof AuthError ? err.status : 503});
  }
}
