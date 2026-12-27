import {configured,pool} from "@/lib/db/pool";
import {digest} from "@/lib/db/identity";
import {invitationRoleNames,type InvitationRole} from "@/lib/workspace-invitations";

export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
  const {token}=await params;
  const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"};
  if(!configured() || !/^[A-Za-z0-9_-]{43}$/.test(token))return Response.json(null,{status:404,headers});
  const {rows:[invite]}=await pool().query<{name:string;email:string;role:InvitationRole}>(`SELECT o.name,i.email,i.role
    FROM workspace_invitations i JOIN organizations o ON o.id=i.org_id AND o.access_enabled
    WHERE i.token_hash=$1 AND i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>now()`,[digest(token)]);
  return Response.json(invite?{name:invite.name,email:invite.email,role:invitationRoleNames[invite.role]}:null,{headers});
}
