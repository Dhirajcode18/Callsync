import { z } from "zod";
import { pool } from "./db/pool";
import type { VerifiedSession } from "./auth/session";

export type Owner = Pick<VerifiedSession,"orgId"|"userId">;
export type Match = {title:string; content:string; kind:string};
export type Source = {id:string; kind:string; title:string; origin:string|null; revision:number; size:number; uses:number};
export const selection=z.array(z.uuid()).max(12);
export const querySchema=z.string().trim().min(1).max(1000);

const stop=new Set("is a an the do does can you your what when how where did it for much are we to me please about have of any i would like tell at on in and or be will this that there which who with my from है क्या कितने की का के हैं और".split(" "));
const aliases=new Map<string,string>();
for(const group of ["price cost costs pricing fee fees charges charge फीस कीमत","hours timings timing open opening खुलते समय","location address located पता","sunday sundays रविवार","consultation consult","service services","payment payments","appointment appointments booking book","available availability","doctor doctors dr","child children kids","parking पार्किंग"]){
  const words=group.split(" ");
  for(const term of words) aliases.set(term,words[0]);
}

// Sparse local embeddings: normalised unigrams and adjacent pairs, with IDF at search time.
export function vector(text:string){
  const words=(text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)??[])
    .filter(w=>!stop.has(w) && w.length<=64).map(w=>aliases.get(w)??w);
  const weights:Record<string,number>=Object.create(null);
  words.forEach((word,i)=>{
    weights[word]=(weights[word]??0)+1;
    if(i) weights[words[i-1]+" "+word]=2;
  });
  for(const term of Object.keys(weights)) weights[term]=1+Math.log(weights[term]);
  return weights;
}

export function passages(body:string,title:string,kind:string){
  const pieces:string[]=[];
  const lines=kind==="faq"?[title.replace(/\?+$/,"")+"? "+body]:body.replace(/\r/g,"").replace(/\n[ \t]*(?:A|Answer)[.:]\s*/gi," ").split(/\n+/);
  for(const line of lines){
    let rest=line.trim();
    while(rest){
      let end=rest.length;
      if(end>600) {
        end=rest.lastIndexOf(" ",600);
        if(end<250) end=600;
      }
      pieces.push(rest.slice(0,end));
      rest=rest.slice(end).trim();
    }
  }
  if(!pieces.length || pieces.length>10000) throw new RangeError("Use a source with 1 to 10,000 non-empty lines.");
  return pieces.map((content,position)=>{
    const weights=vector(content);
    return {position,content,terms:Object.keys(weights),weights};
  });
}

export async function ownsSources(owner:Owner,ids:string[]=[]){
  if(!ids.length) return true;
  const result=await pool().query("SELECT id FROM knowledge_sources WHERE org_id=$1 AND user_id=$2 AND id=ANY($3::uuid[])",
    [owner.orgId,owner.userId,ids]);
  return result.rowCount===ids.length;
}

export async function retrieve(owner:Owner,ids:string[]|undefined,question:string):Promise<Match[]> {
  if(ids && !ids.length) return [];
  const words=Object.keys(vector(question)).slice(0,70);
  if(!words.length) return [];
  const {rows}=await pool().query<Match>(`
    WITH hits AS (
      SELECT s.id,s.title,s.kind,p.position,p.content,k.term,
        (p.weights->>k.term)::float AS tf, count(*) OVER (PARTITION BY k.term) AS df,
        cardinality(p.terms) AS length
      FROM knowledge_sources s JOIN knowledge_passages p ON p.source_id=s.id
      JOIN unnest($4::text[]) k(term) ON p.weights ? k.term
      WHERE s.org_id=$1 AND s.user_id=$2 AND ($3::uuid[] IS NULL OR s.id=ANY($3::uuid[])) AND p.terms && $4::text[]
    )
    SELECT title,kind,content FROM hits GROUP BY id,title,kind,position,content
    ORDER BY sum(tf*ln(1+10000.0/df)) / sqrt(12+max(length)) DESC,id,position LIMIT 3
  `,[owner.orgId,owner.userId,ids,words]);
  return rows;
}
