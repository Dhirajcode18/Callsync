import { configured } from "./pool";
import { PostgresClient } from "./query";
// Server-only operations such as provider callbacks must supply their own tenant filters.
export function createPostgresAdminClient(){
  return configured() ? new PostgresClient() : null;
}
