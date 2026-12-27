import type {workspaceActions} from "@/actions/workspace";

type Actions=typeof workspaceActions;

export async function callWorkspaceAction<Name extends keyof Actions>(
  action:Name,
  payload:Parameters<Actions[Name]>[0],
):Promise<Awaited<ReturnType<Actions[Name]>>>{
  const response=await fetch("/api/workspace/actions",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action,payload}),
  });
  const result=await response.json();
  if(!response.ok)throw new Error(result.error || "Workspace action failed.");
  return result;
}
