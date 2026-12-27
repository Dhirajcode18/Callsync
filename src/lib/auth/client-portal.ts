import {configured,pool} from "@/lib/db/pool";
import {digest} from "@/lib/db/identity";

export async function portalClient(token:string|undefined){
  if(!token || !configured())return null;
  const {rows:[client]}=await pool().query<{id:string;org_id:string;full_name:string;name:string;slug:string}>(`
    SELECT c.id,c.org_id,c.full_name,o.name,o.slug FROM account_sessions s
    JOIN client_portal_accounts p ON p.account_id=s.account_id
    JOIN contacts c ON c.id=p.contact_id AND c.org_id=p.org_id JOIN organizations o ON o.id=p.org_id
    WHERE s.token_hash=$1 AND s.expires_at>now() AND p.access_enabled AND o.access_enabled`,[digest(token)]);
  return client??null;
}
