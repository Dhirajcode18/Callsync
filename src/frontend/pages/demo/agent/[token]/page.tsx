import {useLoaderData,useParams} from "react-router-dom";
import DemoChat from "./DemoChat";

export default function Demo(){
  const {token}=useParams<{token:string}>();
  const data=useLoaderData<{name:string;business:string;opening:string}>();
  return <><title>Agent demo</title><meta name="robots" content="noindex, nofollow"/>
    <DemoChat token={token!} {...data}/></>;
}
