const { buildSync } = require("esbuild");
const { spawn } = require("node:child_process");
const { createServer } = require("node:http");
const { randomUUID } = require("node:crypto");
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

// Browser component test with the real handlers and a transaction-scoped session.
module.exports = async function browser(request) {
  const key = "/" + randomUUID() + "/";
  const js = buildSync({
    bundle: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
    stdin: {
      resolveDir: process.cwd(),
      loader: "jsx",
      contents: `
 import React from 'react'
 import {createRoot} from 'react-dom/client'
 import {MemoryRouter} from 'react-router-dom'
 import Page from './src/frontend/pages/agents/page'
 const send=window.fetch.bind(window)
 let inflight=0
 window.fetch=async(path,opts)=>{
   inflight++
   try{
     const response=await send('./'+path.slice(5),opts)
     await response.clone().text()
     return response
   }finally{setTimeout(()=>inflight--,80)}
 }
 createRoot(document.querySelector('main')).render(<MemoryRouter><Page/></MemoryRouter>)
 const all=s=>[...document.querySelectorAll(s)]
 const buttons=t=>all('button').filter(b=>b.textContent.trim()===t)
 const results=[]
 async function until(fn,label){
   for(let i=0;i<160;i++){
    if(!inflight&&fn()){results.push(label);return}
    await new Promise(r=>setTimeout(r,30))
   }
   throw Error(label+' '+(document.querySelector('[role=status]')?.innerText||''))
 }
 async function test(){
  await until(()=>buttons('Run Now').length===6,'six cards')
  buttons('Pause')[0].click()
  await until(()=>buttons('Run Now')[0].disabled,'pause')
  buttons('Enable')[0].click()
  await until(()=>!buttons('Run Now')[0].disabled,'resume')
  for(let i=0;i<6;i++){
   const select=all('select')[i+2]
   select.value='human_in_loop'
   select.dispatchEvent(new Event('change',{bubbles:true}))
   await until(()=>all('select')[i+2].value==='human_in_loop','mode '+i)
   // Read-only reviews finish immediately. Use a write command to exercise approval on every card.
   buttons('Run Now')[i].click()
   await until(()=>buttons('Run Now')[i]&&!buttons('Run Now')[i].disabled,'run '+i)
   if(!buttons('Reject').length){
     const agent=all('select')[0]
     agent.selectedIndex=i
     agent.dispatchEvent(new Event('change',{bubbles:true}))
     const input=document.querySelector('input')
     Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Create follow-up task')
     input.dispatchEvent(new Event('input',{bubbles:true}))
     await new Promise(r=>setTimeout(r,60))
     buttons('Run task')[0].click()
   }
   await until(()=>buttons('Reject').length===1,'approval queue '+i)
   buttons(i%2?'Approve & Execute':'Reject')[0].click()
   await until(()=>!buttons('Reject').length,'decision '+i)
  }
  const input=document.querySelector('input')
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Create follow-up task')
  input.dispatchEvent(new Event('input',{bubbles:true}))
  await new Promise(r=>setTimeout(r,50))
  buttons('Run task')[0].click()
  await until(()=>buttons('Reject').length===1&&document.querySelector('details') && document.body.textContent.includes('Create follow-up task'),'commander and log')
 }
 test().then(()=>send('./result',{method:'POST',body:JSON.stringify(results)})).catch(e=>send('./result',{method:'POST',body:JSON.stringify({failed:e.message,results})}))
 `,
    },
    alias: { "@/store/revos-store": "./scripts/fleet-store-stub.cjs", "@": "./src" },
  }).outputFiles[0].text;
  let done;
  const result = new Promise((resolve) => (done = resolve));
  const server = createServer(async (req, res) => {
    if (!req.url.startsWith(key)) {
      res.writeHead(404).end();
      return;
    }
    const path = req.url.slice(key.length);
    if (!path) {
      res.setHeader("Content-Type", "text/html");
      res.end('<main></main><script src="./page.js"></script>');
      return;
    }
    if (path === "page.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end(js);
      return;
    }
    let data = "";
    for await (const chunk of req) data += chunk;
    if (path === "result") {
      res.end();
      done(JSON.parse(data));
      return;
    }
    if (!["agents", "agents/approvals", "agents/config", "agents/run"].includes(path)) {
      res.writeHead(404).end();
      return;
    }
    const reply = await request(path, data ? JSON.parse(data) : undefined);
    res.writeHead(reply.http, { "Content-Type": "application/json" }).end(JSON.stringify(reply));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const child = spawn(
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    [
      "--headless",
      "--disable-background-networking",
      "--no-first-run",
      "--disable-sync",
      "--disable-extensions",
      "--user-data-dir=" + mkdtempSync(join(tmpdir(), "fleet-")),
      "http://127.0.0.1:" + server.address().port + key,
    ],
    { windowsHide: true, stdio: "ignore" },
  );
  child.on("error", (e) => done({ failed: e.message }));
  child.on("exit", (code) => done({ failed: "Edge exited " + code }));
  const timeout = setTimeout(() => done({ failed: "timeout" }), 45000);
  try {
    return await result;
  } finally {
    clearTimeout(timeout);
    child.kill();
    server.close();
  }
};
