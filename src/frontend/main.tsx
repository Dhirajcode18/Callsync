import {createRoot} from "react-dom/client";
import {
  createBrowserRouter,
  isRouteErrorResponse,
  Link,
  Outlet,
  replace,
  RouterProvider,
  ScrollRestoration,
  useLocation,
  useRouteError,
  type RouteObject,
} from "react-router-dom";
import {AppShell} from "@/components/layout/AppShell";
import UnavailableDemo from "./pages/demo/agent/[token]/not-found";
import {pageLoaders,requirePageAccess} from "./route-loaders";
import "./globals.css";

const pageModules=import.meta.glob<{default:React.ComponentType}>("./pages/**/page.tsx");

function Shell(){
  return <AppShell><Outlet/><ScrollRestoration/></AppShell>;
}

function Loading(){
  return <main className="p-6 text-sm text-zinc-500" role="status">Loading CallSync…</main>;
}

function RouteError(){
  const error=useRouteError();
  const {pathname}=useLocation();
  const missing=isRouteErrorResponse(error) && error.status===404;
  if(missing && pathname.startsWith("/demo/agent/"))return <UnavailableDemo/>;
  return <main className="mx-auto max-w-lg px-5 py-24">
    <h1 className="text-2xl font-semibold">{missing?"Page not found":"Could not load this page"}</h1>
    {!missing && <button className="mt-4 text-indigo-600 underline" onClick={()=>window.location.reload()}>Try again</button>}
    <p className="mt-4"><Link className="text-indigo-600 underline" to="/">Back to CallSync</Link></p>
  </main>;
}

const aliases:Record<string,string>={
  "/workspace":"/dashboard",
  "/super-admin":"/platform",
  "/super-admin/login":"/platform/login",
  "/crm/products":"/catalog",
  "/dashboard/activities":"/dashboard?tab=overview",
  "/dashboard/channels":"/dashboard?tab=channels",
  "/dashboard/phone":"/dashboard?tab=calls",
  "/dashboard/sales":"/dashboard?tab=sales",
  "/engage/campaigns":"/campaigns",
  "/engage/templates":"/channels",
};

const pages:RouteObject[]=Object.entries(pageModules).map(([file,load])=>{
  const path=file.slice("./pages".length,-"/page.tsx".length).replace(/\[([^\]]+)\]/g,":$1") || "/";
  return {
    path,
    caseSensitive:true,
    loader:requirePageAccess(pageLoaders[path]),
    lazy:async ()=>({Component:(await load()).default}),
  };
});

const router=createBrowserRouter([{
  Component:Shell,
  ErrorBoundary:RouteError,
  HydrateFallback:Loading,
  children:[
    ...pages,
    ...Object.entries(aliases).map(([path,target])=>({
      path,caseSensitive:true,loader:requirePageAccess(async ({request})=>{
        const destination=new URL(target,request.url);
        for(const [key,value] of new URL(request.url).searchParams) {
          if(!destination.searchParams.has(key)) destination.searchParams.set(key,value);
        }
        return replace(destination.pathname+destination.search);
      }),
    })),
    {path:"/client",caseSensitive:true,loader:requirePageAccess(pageLoaders["/client"])},
    {path:"*",loader:requirePageAccess(async ()=>{throw new Response(null,{status:404});})},
  ],
}]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router}/>);
