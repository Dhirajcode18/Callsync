import type {NextRequest} from "next/server";
import {pageAccess} from "@/lib/auth/page-access";

export async function GET(request:NextRequest){
  const pathname=request.nextUrl.searchParams.get("path");
  if(!pathname || !/^\/(?![\/\\])[^?#\\]*$/.test(pathname))return new Response(null,{status:400});
  const result=await pageAccess(request,pathname);
  return Response.json(result,{status:result?.notFound?404:200,headers:{"Cache-Control":"private, no-store"}});
}
