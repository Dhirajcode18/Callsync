import {cookies,headers} from "next/headers";
import {digest} from "@/lib/db/identity";
import {pool} from "@/lib/db/pool";
import {platformHost} from "./platform-host";

export const platformCookie="bos_platform";
export async function platformOperator(){
  if(!platformHost((await headers()).get("host")))return null;
  const token=(await cookies()).get(platformCookie)?.value;
  if(!token)return null;
  const result=await pool().query("SELECT email FROM platform_sessions WHERE token_hash=$1 AND expires_at>now()",[digest(token)]);
  return result.rows[0]?.email as string|undefined ?? null;
}
