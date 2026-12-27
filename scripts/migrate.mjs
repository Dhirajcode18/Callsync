import pg from "pg";
import {readdir,readFile} from "node:fs/promises";
import {loadEnvFile} from "node:process";
import {existsSync} from "node:fs";
if (existsSync(".env.local")) loadEnvFile(".env.local");
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL");
const db = new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try {
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(790419)");
  await db.query("CREATE TABLE IF NOT EXISTS business_os_migrations(name text primary key, applied_at timestamptz default now())");
  for (const file of (await readdir("database/migrations")).filter(f=>f.endsWith(".sql")).sort()) {
    if ((await db.query("SELECT 1 FROM business_os_migrations WHERE name=$1",[file])).rowCount) continue;
    await db.query(await readFile("database/migrations/"+file,"utf8"));
    await db.query("INSERT INTO business_os_migrations(name) VALUES ($1)",[file]);
    console.log("Applied",file);
  }
  await db.query("COMMIT");
} catch(error) {
  await db.query("ROLLBACK");
  throw error;
} finally { await db.end(); }
