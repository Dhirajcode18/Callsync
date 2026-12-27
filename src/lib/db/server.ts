import { configured } from "./pool";
import { identity } from "./identity";
import { PostgresClient } from "./query";
export { configured };
export async function createPostgresServerClient(){
  if(!configured()) return null;
  const user=await identity();
  if(!user?.org_id || !user.is_active) throw Error("Sign in required");
  return new PostgresClient(user.org_id);
}
