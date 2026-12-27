"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines, Mic, MicOff, PhoneOff, Volume2 } from "lucide-react";
import ActionPanel from "./ActionPanel";
import { Link } from "react-router-dom";
import {createRecorder} from "@/lib/call-recorder";
import {saveSession,type SessionData,type TranscriptLine} from "@/lib/agent-history";
import type { AgentRef } from "@/lib/agent-actions";
import { labels, suggestedAction } from "@/lib/conversation-flow";
import { greeting, type VoiceProfile } from "@/lib/voice-profile";

import { Room, RoomEvent, Track, createLocalAudioTrack, type LocalAudioTrack } from "livekit-client";

type Line = TranscriptLine & {id:string};
type Call = { room: Room; mic?: LocalAudioTrack; timeout?: number; audio?: HTMLAudioElement; limit?: number; ticker?: number;
  recorder?:ReturnType<typeof createRecorder>; started?:number; lines:Line[] };

function release(call: Call) {
  window.clearTimeout(call.timeout);
  window.clearTimeout(call.limit);
  window.clearInterval(call.ticker);
  call.mic?.stop();
  call.audio?.remove();
  call.room.removeAllListeners();
  void call.room.disconnect();
}

export default function TestCall({agent,profile,busy,setBusy,offline}:{
  agent?:AgentRef;
  profile?:VoiceProfile; busy:boolean; setBusy:(value:boolean)=>void; offline:boolean;
}) {
  const current = useRef<Call | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const [language, setLanguage] = useState<VoiceProfile["language"]>(profile?.language || "en-IN");
  const [remaining,setRemaining] = useState(120);
  const [confirm,setConfirm] = useState(false);
  const [status, setStatus] = useState("Ready to test");
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [path,setPath]=useState<string[]>([]);
  const flow=profile?.flow;
  const [keepText,setKeepText]=useState(false);
  const [record,setRecord]=useState(false);
  const [historyId,setHistoryId]=useState("");
  const [saving,setSaving]=useState(false);
  const [retry,setRetry]=useState<{data:SessionData;audio?:Blob}>();
  const [warning,setWarning]=useState("");
  const questions=lines.filter(line=>line.speaker==="You").map(line=>line.text);

  useEffect(() => () => {
    const call = current.current;
    current.current = null;
    if (call) {
      void call.recorder?.finish().catch(()=>{});
      release(call);
    }
  }, []);

  useEffect(() => {
    const box = transcript.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [lines]);

  async function persist(data:SessionData,audio?:Blob){
    setBusy(true);setSaving(true);
    try{
      await saveSession(data,audio);
      setHistoryId(data.id);setRetry(undefined);
    }catch{
      setRetry({data,audio});
    }finally{setSaving(false);setBusy(false);}
  }

  function end(call: Call | null, message = "", limit=false) {
    if (!call || current.current !== call) return;
    current.current = null;
    const recording=call.recorder?.finish().catch(()=>undefined);
    release(call);
    if(call.started){
      const data:SessionData={id:crypto.randomUUID(),agentId:agent?.id,name:profile?.name||"Sample receptionist",
        language,channel:"voice",started:new Date(call.started).toISOString(),
        seconds:Math.min(300,Math.round((Date.now()-call.started)/1000)),
        outcome:limit?"limit":message?"failed":call.audio?"completed":"cancelled",
        transcript:keepText?call.lines:null,recordConsent:record};
      setSaving(true);
      void Promise.resolve(recording).then(audio=>{
        if(record && call.audio && !audio)setWarning("Recording unavailable. Call details can still be saved.");
        return persist(data,audio);
      });
    }else setBusy(false);
    setConnected(false);
    setMuted(false);
    setBlocked(false);
    setStatus("Call ended");
    setError(message);
  }

  async function start() {
    if (current.current || offline) return;
    setConfirm(false);

    setRemaining(120);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Open this page on localhost or HTTPS to use your microphone.");
      return;
    }
    const room = new Room();
    const call: Call = { room,lines:[] };
    current.current = call;
    const active = () => current.current === call;
    setBusy(true);
    setLines([]);
    setPath([]);
    setWarning("");setHistoryId("");setRetry(undefined);
    setError("");
    setStatus("Waiting for microphone");
    let failure = "Allow microphone access and check your input device.";
    try {
      if(record){
        failure="Recording is unavailable in this browser. Turn it off or try another browser.";
        call.recorder=createRecorder();
      }
      failure="Allow microphone access and check your input device.";
      const mic = await createLocalAudioTrack({ echoCancellation: true, noiseSuppression: true });
      if (!active()) return mic.stop();
      call.mic = mic;
      if(call.recorder){
        failure="Recording could not start. No paid session started.";
        await call.recorder.prepare(mic.mediaStreamTrack);
        if(!active())return;
      }
      mic.mediaStreamTrack.onended = () => end(call, "Microphone disconnected.");
      setStatus("Connecting");
      failure = "Could not start a session. Check your connection and sign in again.";
      const response = await fetch("/api/agents/voice", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, profile, confirmPaidTest:true }),
      });
      const data = await response.json();
      if (!active()) return;
      if (!response.ok) return end(call, data.error || failure);

      room.on(RoomEvent.DataReceived,(bytes,participant,_,topic)=>{
        if(!active() || !participant || !flow || topic!=="callsync.flow" || bytes.length>1200) return;
        try {
          const ids:unknown=JSON.parse(new TextDecoder().decode(bytes));
          if(Array.isArray(ids) && ids[0]==="start" && ids.length<=flow.length &&
              ids.every(id=>flow.some(n=>n.id===id))) setPath(ids);
        } catch { /* A missing preview should never interrupt the audio. */ }
      });
      room.registerTextStreamHandler("lk.transcription", async (reader, participant) => {
        const id = reader.info.attributes?.["lk.segment_id"] || reader.info.id;
        const speaker:Line["speaker"] = participant.identity === room.localParticipant.identity ? "You" : "Assistant";
        let text = "";
        try {
          for await (const chunk of reader) {
            if (!active()) return;
            text += chunk;
            const line = { id, speaker, text };
            call.lines=call.lines.some(item=>item.id===id)
              ?call.lines.map(item=>item.id===id?line:item):[...call.lines,line];
            setLines(call.lines);
          }
        } catch {
          // LiveKit closes open text streams on hangup. Keep the partial text.
          if (active()) setError("Part of the transcript was interrupted.");
        }
      });
      room.on(RoomEvent.TrackSubscribed, track => {
        if (!active() || track.kind !== Track.Kind.Audio) return;
        window.clearTimeout(call.timeout);
        call.audio?.remove();
        call.audio = track.attach();
        try{call.recorder?.attach(track.mediaStreamTrack);}catch{setWarning("Audio recording was interrupted.");}
        document.body.appendChild(call.audio);
        setConnected(true);
        setStatus("Connected");
        setBlocked(!room.canPlaybackAudio);
      });
      room.on(RoomEvent.ParticipantAttributesChanged, changed => {
        const state = changed["lk.agent.state"];
        if (active() && ["listening", "thinking", "speaking"].includes(state))
          setStatus(state === "speaking" ? "Assistant speaking" : state === "thinking" ? "Thinking" : "Listening");
      });
      room.on(RoomEvent.AudioPlaybackStatusChanged, () => setBlocked(!room.canPlaybackAudio));
      room.on(RoomEvent.ParticipantDisconnected, () => end(call, call.audio && profile?.flow ? "" : "The voice agent disconnected. Check the worker and try again."));
      room.on(RoomEvent.Disconnected, () => end(call, "LiveKit disconnected. Start a new test."));
      failure = "Could not connect to LiveKit. Check your network and LiveKit settings.";
      setStatus("Connecting to LiveKit");
      call.started=Date.now();
      const deadline = call.started+120000;
      call.limit = window.setTimeout(()=>end(call, "Two-minute test limit reached.",true),120000);
      call.ticker = window.setInterval(()=>setRemaining(Math.max(0,Math.ceil((deadline-Date.now())/1000))),1000);
      await room.connect(data.url, data.token);
      if (!active()) return void room.disconnect();
      if (!call.audio) {
        setStatus("Waiting for agent");
        call.timeout = window.setTimeout(() => end(call, room.remoteParticipants.size
          ? "The agent joined but its audio track did not connect. Please retry."
          : "The voice agent did not join the room. Check the worker connection and retry."), 45000);
      }
      await room.localParticipant.publishTrack(mic, { source: Track.Source.Microphone });
    } catch {
      end(call, failure);
    }
  }

  async function toggleMute() {
    const call = current.current;
    if (!call?.mic) return;
    try {
      if (call.mic.isMuted) await call.mic.unmute();
      else await call.mic.mute();
      if (current.current === call) {
        call.recorder?.mute(call.mic.isMuted);
        setMuted(call.mic.isMuted);
      }
    } catch {
      end(call, "Could not switch the microphone. Please reconnect.");
    }
  }

  return (
    <div className="space-y-4">
      <header className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
        <h2 className="font-semibold">{profile ? profile.name + " · " + profile.business : "Sample receptionist"} · {profile?.voice || "CallSync"}</h2>
        <p className="mt-1 text-sm">{profile?.goal || "Practise scheduling a product demo."}</p>
        {profile && <p className="mt-2 text-sm italic">“{greeting({...profile,language})}”</p>}
      </header>
      {flow && <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
        <h2 className="font-semibold">{busy?"Live call path":path.length?"Last call path":"Call flow"}</h2>
        {!path.length ? <p className="text-sm text-zinc-500">{flow.length} nodes. The route appears when the LiveKit worker joins.</p> :
          <ol className="flex flex-wrap items-center gap-2 text-xs" aria-live="polite">
            {path.map((id,i)=>{
              const index=flow.findIndex(n=>n.id===id);
              const node=flow[index];
              if(!node)return null;
              const branch=node.kind==="condition"?(node.next===path[i+1]?" · Match":" · Otherwise"):"";
              return <li key={id} className="flex items-center gap-2">{i>0 && <span aria-hidden="true">→</span>}
                <span className={i===path.length-1?"rounded-lg bg-indigo-600 px-3 py-2 text-white":"rounded-lg bg-zinc-100 px-3 py-2 dark:bg-zinc-800"}>
                  {index+1}. {labels[node.kind]}{branch}
                </span></li>;
            })}
          </ol>}
      </section>}
      <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
        <section className="flex flex-col rounded-2xl bg-zinc-950 p-6 text-white">
          <label className="text-sm text-zinc-300">Conversation language
            <select disabled={busy} value={language} onChange={e => setLanguage(e.target.value as VoiceProfile["language"])}
              className="mt-2 w-full rounded-lg border border-white/20 bg-zinc-900 p-3 text-white">
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">हिन्दी · Hindi</option>
            </select>
          </label>
          <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-6">
            <div className={`rounded-full bg-gradient-to-tr from-indigo-600 to-violet-400 p-7 ring-8 ring-indigo-400/10 shadow-[0_0_60px_#6366f155] ${connected && !muted ? "motion-safe:animate-pulse" : ""}`}>
              <AudioLines size={44} />
            </div>
            <p role="status" className="font-medium">{muted ? "Microphone muted" : status}</p>
          </div>
          {blocked && <button className="mb-3 flex justify-center gap-2" onClick={() => void current.current?.room.startAudio()}><Volume2/> Enable sound</button>}
          <p className="mb-3 text-center text-sm text-amber-200">{busy ? `Paid test · ${remaining}s remaining` : "Uses LiveKit and Sarvam credits · 2 min limit"}</p>
          <fieldset disabled={busy || confirm} className="mb-4 space-y-2 text-sm text-zinc-200">
            <legend className="mb-2 text-xs">Private history saves timing and outcome. Only capture content with everyone’s permission.</legend>
            <label className="block"><input type="checkbox" checked={keepText} onChange={e=>setKeepText(e.target.checked)}/> Save transcript</label>
            <label className="block"><input type="checkbox" checked={record} onChange={e=>setRecord(e.target.checked)}/> Record both voices</label>
          </fieldset>
          <div className="flex flex-wrap gap-2 text-sm font-semibold">
            {saving ? "Saving call…" : !busy ? confirm ? <>
              <p className="w-full text-sm font-normal" role="alert">This starts a billable session, shares matching business excerpts with Sarvam and clears the previous transcript. Your credit balance is unavailable.</p>
              <button disabled={offline} className="rounded-lg bg-amber-200 px-3 py-2 text-zinc-950 disabled:opacity-40" onClick={start}>Start paid test</button>
              <button className="px-3" onClick={()=>setConfirm(false)}>Cancel</button>
            </> : <button disabled={offline} onClick={()=>setConfirm(true)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white py-3 text-zinc-950 hover:bg-indigo-100 disabled:opacity-40"><Mic size={18}/> Start test call</button> : <>
              {connected && <button onClick={toggleMute} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 py-3">{muted ? <Mic size={18}/> : <MicOff size={18}/>}{muted ? "Unmute" : "Mute"}</button>}
              <button onClick={() => end(current.current)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 py-3"><PhoneOff size={18}/>{connected ? "End call" : "Cancel"}</button>
            </>}
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-rose-200">{error}</p>}
        </section>
        <section className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 p-5 dark:border-zinc-800">
            <h2 className="font-semibold">{!busy && lines.length ? "Review your conversation" : "Live transcript"}</h2>
            {!busy && lines.length>0 && <button className="text-sm font-medium text-indigo-600 dark:text-indigo-300" onClick={()=>{
              const file = new Blob([lines.map(l=>l.speaker+" — "+l.text).join("\n\n")],{type:"text/plain;charset=utf-8"});
              const link=document.createElement("a");
              link.href=URL.createObjectURL(file);
              link.download="voice-test.txt";
              link.click();
              setTimeout(()=>URL.revokeObjectURL(link.href),1000);
            }}>Download transcript</button>}
          </div>
          <div ref={transcript} role="log" className="h-96 space-y-4 overflow-y-auto p-5">
            {!lines.length && <div className="mx-auto max-w-xs pt-24 text-center text-sm text-zinc-500">
              <p>{busy ? "Your conversation will appear here." : "Start a call, then try asking"}</p>
              <p className="mt-3 font-medium text-zinc-800 dark:text-zinc-200">{profile
                ? language==="en-IN" ? "“What services do you offer?”" : "“आप कौन सी सेवाएँ देते हैं?”"
                : language === "en-IN" ? "“Can I schedule a product demo tomorrow?”" : "“क्या मैं कल डेमो बुक कर सकती हूँ?”"}</p>
            </div>}
            {lines.map(line => <div key={line.id} className={line.speaker === "You" ? "ml-auto w-fit max-w-[90%]" : "w-fit max-w-[90%]"}>
              <p className="mb-1 text-xs font-medium text-zinc-500">{line.speaker}</p>
              <p className={`rounded-xl px-4 py-3 text-sm ${line.speaker === "You" ? "bg-indigo-600 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>{line.text}</p>
            </div>)}
          </div>
        </section>
      </div>
      {warning && <p role="alert">{warning}</p>}
      {retry && <p role="alert">History could not be saved. <button disabled={saving} className="underline" onClick={()=>void persist(retry.data,retry.audio)}>Retry saving for free</button> before leaving or starting another call.</p>}
      {historyId && <Link className="block text-sm font-semibold text-indigo-600" to={"/agents/history?id="+historyId}>View saved call →</Link>}
      {!busy && agent && questions.length>0 && <ActionPanel agent={agent} historyId={historyId||undefined} lines={questions}
        suggested={suggestedAction(profile?.flow,questions)}/>}
      <p className="text-xs leading-5 text-zinc-500">Use fictional details. LiveKit and Sarvam process the call. End the call and wait for saving to finish before leaving. You can delete saved content in Call history.</p>
    </div>
  );
}
