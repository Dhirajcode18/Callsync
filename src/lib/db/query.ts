import type { PoolClient, QueryResultRow } from "pg";
import { pool } from "./pool";

type Row = Record<string,unknown>;
function ident(key:string){
  if(!/^[a-z_][a-z0-9_]*$/.test(key)) throw Error("Invalid identifier");
  return '"'+key+'"';
}
const columns=(names:string)=>names==="*" ? "*" : names.split(",").map(n=>ident(n.trim())).join(", ");
export class PostgresClient {
  constructor(private orgId?:string,private transaction?:PoolClient){}
  from(table:string){return new Query(table,this.orgId,this.transaction)}
}

// Only server-defined identifiers are accepted. All values are bound parameters.
class Query {
  private fields="*";
  private filters:string[]=[];
  private params:unknown[]=[];
  private sort="";
  private cap="";
  private rows:Row[]=[];
  private operation:"select"|"insert"|"update"="select";
  private conflict?:string;
  constructor(private table:string,private orgId?:string,private transaction?:PoolClient){}
  private bind(value:unknown){
    this.params.push(value);
    return "$"+this.params.length;
  }
  select(fields:string){this.fields=columns(fields);return this}
  eq(key:string,value:unknown){this.filters.push(ident(key)+"="+this.bind(value));return this}
  anyOf(keys:string[],operator:"ilike"|"=",value:string){
    const placeholder=this.bind(value);
    this.filters.push("("+keys.map(k=>ident(k)+" "+operator+" "+placeholder).join(" OR ")+")");
    return this;
  }
  in(key:string,values:unknown[]){this.filters.push(ident(key)+"=ANY("+this.bind(values)+")");return this}
  not(key:string,operator:"is",value:null){
    if(operator!=="is"||value!==null) throw Error("Unsupported filter");
    this.filters.push(ident(key)+" IS NOT NULL");return this
  }
  order(key:string,options:{ascending:boolean}){this.sort=" ORDER BY "+ident(key)+(options.ascending?" ASC":" DESC");return this}
  limit(n:number){this.cap=" LIMIT "+this.bind(n);return this}
  insert(data:Row|Row[]){this.rows=Array.isArray(data)?data:[data];this.operation="insert";return this}
  upsert(data:Row,options={onConflict:"id"}){this.conflict=options.onConflict;return this.insert(data)}
  update(data:Row){this.operation="update";this.rows=[data];return this}
  private statement(){
    const table=ident(this.table);
    const scope=this.table==="organizations"?"id":"org_id";
    if(this.orgId && this.operation!=="select" && this.rows.some(row=>
      (this.operation==="insert" || scope in row) && row[scope]!==this.orgId)) throw Error("Workspace mismatch");
    const keys=Object.keys(this.rows[0]??{}).filter(k=>this.rows[0][k]!==undefined);
    const param=(row:Row,key:string)=>{
      const value=row[key];
      return this.bind(Array.isArray(value)&&!["tags","features","assigned_group_ids"].includes(key)?JSON.stringify(value):value);
    };
    if(this.operation==="insert"){
      const values=this.rows.map(row=>"("+keys.map(k=>param(row,k)).join(",")+")");
      let sql="INSERT INTO "+table+" ("+keys.map(ident).join(",")+") VALUES "+values.join(",");
      if(this.conflict){
        const assignments=keys.filter(k=>k!=="id" && k!=="org_id").map(k=>ident(k)+"=excluded."+ident(k));
        sql+=" ON CONFLICT ("+columns(this.conflict)+") DO UPDATE SET "+assignments.join(",");
        if(keys.includes("org_id")) sql+=" WHERE "+table+".org_id=excluded.org_id";
      }
      return sql+" RETURNING "+this.fields;
    }
    if(this.orgId) this.eq(scope,this.orgId);
    const where=this.filters.length?" WHERE "+this.filters.join(" AND "):"";
    if(this.operation==="update"){
      if(!where) throw Error("Missing update filter");
      return "UPDATE "+table+" SET "+keys.map(k=>ident(k)+"="+param(this.rows[0],k)).join(",")+where+" RETURNING "+this.fields;
    }
    return "SELECT "+this.fields+" FROM "+table+where+this.sort+this.cap;
  }
  private async execute(){
    try{
      const {rows,fields}=await (this.transaction ?? pool()).query<QueryResultRow>(this.statement(),this.params);
      for(const field of fields) {
        if(field.dataTypeID===1700) for(const row of rows) {
          if(row[field.name]!==null) row[field.name]=Number(row[field.name]);
        }
      }
      return {data:rows,error:null};
    }catch(err){
      console.error("PostgreSQL query failed",this.table,(err as {code?:string}).code);
      return {data:null,error:{message:"Database operation failed"}};
    }
  }
  then<T,U>(resolve:(value:Awaited<ReturnType<Query["execute"]>>)=>T,reject:(reason:unknown)=>U){
    return this.execute().then(resolve,reject);
  }
  async maybeSingle(){
    const {data,error}=await this.execute();
    if(data && data.length>1) return {data:null,error:{message:"Expected at most one row"}};
    return {data:data?.[0]??null,error};
  }
  async single(){
    const result=await this.maybeSingle();
    return result.data || result.error ? result : {data:null,error:{message:"Row missing"}};
  }
}
