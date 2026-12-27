import {loadEnvFile} from "node:process";
import {randomBytes,createHash} from "node:crypto";
import pg from "pg";

loadEnvFile(".env.local");
const url=new URL(process.env.DATABASE_URL);
if(process.env.NODE_ENV==="production" || url.hostname!=="127.0.0.1" || url.port!=="55432" ||
   url.pathname!=="/business_os" || url.search || (process.env.PLATFORM_ADMIN_HOST && process.env.PLATFORM_ADMIN_HOST!=="platform.localhost:3000"))
  throw Error("This command only supports the local CallSync development database.");
const db=new pg.Client({connectionString:url.href});
await db.connect();
try {
  const token=randomBytes(32).toString("base64url");
  const result=await db.query(`INSERT INTO platform_password_resets(email,token_hash,expires_at)
    SELECT email,$1,now()+interval '30 minutes' FROM platform_operators WHERE email='you@example.com' FOR UPDATE
    ON CONFLICT(email) DO UPDATE SET token_hash=excluded.token_hash,requested_at=now(),expires_at=excluded.expires_at`,
    [createHash("sha256").update(token).digest("hex")]);
  if(!result.rowCount)throw Error("Local example operator not found.");
  console.log("Private one-time link for you@example.com. Expires in 30 minutes. Do not share.");
  console.log("http://platform.localhost:3000/platform/reset#"+token);
} finally {await db.end();}
