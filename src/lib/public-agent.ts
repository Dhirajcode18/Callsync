import {z} from "zod";
import {pool} from "./db/pool";
import type {VoiceProfile} from "./voice-profile";

export async function publicAgent(token:string){
  if(!z.uuid().safeParse(token).success)return null;
  const {rows:[agent]}=await pool().query<{org_id:string;user_id:string;published:VoiceProfile}>(
    `SELECT v.org_id,v.user_id,v.published FROM voice_drafts v
     JOIN users u ON u.id=v.user_id AND u.org_id=v.org_id AND u.is_active
     JOIN organizations o ON o.id=v.org_id AND o.access_enabled
     WHERE v.demo_token=$1 AND v.published IS NOT NULL`,[token]);
  return agent ?? null;
}
