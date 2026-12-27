import {replace, type LoaderFunctionArgs} from "react-router-dom";

async function read<T>(request:Request,path:string){
  const response=await fetch(path,{signal:request.signal});
  if(!response.ok)throw response;
  return await response.json() as T;
}

type PageLoader=(args:LoaderFunctionArgs)=>Promise<unknown>;

export function requirePageAccess(load?:PageLoader):PageLoader{
  return async args=>{
    const {request}=args;
    const pathname=new URL(request.url).pathname.replace(/\/+$/,"") || "/";
    const query=new URLSearchParams({path:pathname});
    const access=await read<{redirect?:string}|null>(request,"/api/route-access?"+query);
    if(access?.redirect)throw replace(access.redirect);
    return load ? load(args) : null;
  };
}

function clientPath(slug:string){
  return "/client/"+encodeURIComponent(slug);
}

export const pageLoaders:Record<string,PageLoader>={
  "/admin/accounts":({request})=>read(request,"/api/settings/accounts"),
  "/client":async ({request})=>{
    const {slug}=await read<{slug:string}>(request,"/api/client");
    return replace(clientPath(slug));
  },
  "/client/:slug":({request,params})=>{
    const query=new URLSearchParams({slug:params.slug!,tab:new URL(request.url).searchParams.get("tab") ?? ""});
    return read(request,"/api/client?"+query);
  },
  "/client/:slug/login":async ({request,params})=>{
    const slug=params.slug!;
    const query=new URLSearchParams({screen:"login",slug});
    const result=await read<{signedIn:boolean}>(request,"/api/client?"+query);
    return result.signedIn ? replace(clientPath(slug)) : result;
  },
  "/demo/agent/:token":({request,params})=>read(request,"/api/demo/agent/"+encodeURIComponent(params.token!)),
  "/invite/:token":({request,params})=>read(request,"/api/invitations/"+encodeURIComponent(params.token!)),
  "/platform":async ({request})=>{
    const search=new URL(request.url).searchParams;
    search.delete("screen");
    try{
      return await read(request,"/api/platform?"+search);
    }catch(error){
      if(error instanceof Response && error.status===401)return replace("/platform/login");
      throw error;
    }
  },
  "/platform/login":async ({request})=>{
    const {signedIn}=await read<{signedIn:boolean}>(request,"/api/platform?screen=login");
    return signedIn ? replace("/platform") : null;
  },
};
