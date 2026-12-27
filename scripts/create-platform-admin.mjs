import pg from "pg";
import {loadEnvFile} from "node:process";
import {randomBytes,scryptSync} from "node:crypto";

const email=process.argv[2]?.trim().toLowerCase();
if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error("Supply the platform operator's email as an argument.");
let password="";
for await(const chunk of process.stdin)password+=chunk;
password=password.replace(/\r?\n$/,"");
if(password.length<12 || password.length>256)throw Error("Pass a password of 12 to 256 characters on standard input.");
loadEnvFile(".env.local");
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
const salt=randomBytes(16).toString("hex");
const hash=salt+":"+scryptSync(password,salt,64).toString("hex");
await db.connect();
try{
  const result=await db.query("INSERT INTO platform_operators(email,password_hash) VALUES($1,$2) ON CONFLICT DO NOTHING",[email,hash]);
  if(!result.rowCount)throw Error("This platform operator already exists.");
  console.log("Platform operator created.");
}finally{await db.end();}
