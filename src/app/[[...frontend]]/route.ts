import {readFile} from "node:fs/promises";
import {extname,join} from "node:path";
import type {NextRequest} from "next/server";
import {pageAccess} from "@/lib/auth/page-access";

const output=join(process.cwd(),"frontend-dist");
const assetTypes:Record<string,string>={
  ".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",
};

export async function GET(request:NextRequest){
  const {pathname}=request.nextUrl;
  if(pathname==="/api" || pathname.startsWith("/api/") || pathname.startsWith("/_next/")){
    return new Response(null,{status:404});
  }

  if(pathname.startsWith("/assets/")){
    const name=pathname.slice("/assets/".length);
    const contentType=assetTypes[extname(name)];
    if(!contentType || !/^[\w.-]+$/.test(name))return new Response(null,{status:404});
    const asset=await readFile(join(output,"assets",name)).catch(()=>null);
    return asset ? new Response(asset,{headers:{
      "Content-Type":contentType,"Cache-Control":"public, max-age=31536000, immutable",
    }}) : new Response(null,{status:404});
  }

  const access=await pageAccess(request,pathname);
  if(access?.notFound)return new Response("Not found",{status:404});
  if(access?.redirect)return new Response(null,{status:307,headers:{
    Location:access.redirect,"Cache-Control":"private, no-store",
  }});

  const html=await readFile(join(output,"index.html"),"utf8").catch(()=>null);
  if(!html)return new Response("The React frontend has not been built. Run npm run build:frontend.",{status:503});
  const headers=new Headers({
    "Content-Type":"text/html; charset=utf-8",
    "Cache-Control":"private, no-store",
    "Referrer-Policy":"strict-origin",
  });
  if(/^\/(demo\/agent|invite)\//.test(pathname)){
    headers.set("Referrer-Policy","no-referrer");
    headers.set("X-Robots-Tag","noindex, nofollow");
  }
  return new Response(html,{headers});
}
