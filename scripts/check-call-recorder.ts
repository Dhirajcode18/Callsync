import assert from "node:assert/strict";
import {createRecorder} from "../src/lib/call-recorder";

async function run(){
  const mic={gain:{value:1},connect:()=>{}};
  const sources=new Map<string,unknown>();
  let closed=0,stopped=0,started=0;
  const mix={stream:{getTracks:()=>[{stop:()=>stopped++}]}};
  class Context {
    state="running";
    async resume(){}
    createMediaStreamDestination(){return mix;}
    createGain(){return mic;}
    createMediaStreamSource(stream:{tracks:string[]}){
      const key=stream.tracks[0];
      return {connect:(node:unknown)=>sources.set(key,node),disconnect:()=>sources.delete(key)};
    }
    async close(){closed++;}
  }
  class Recorder {
    static isTypeSupported(type:string){return type.startsWith("audio/webm");}
    constructor(stream:unknown){assert.equal(stream,mix.stream);}
    state="inactive";
    ondataavailable?:(event:{data:Blob})=>void;
    onstop?:()=>void;
    start(){started++;this.state="recording";}
    stop(){
      this.ondataavailable?.({data:new Blob(["offline fixture"])});
      this.onstop?.();
    }
  }
  Object.assign(globalThis,{window:globalThis,AudioContext:Context,MediaRecorder:Recorder,
    MediaStream:class {constructor(public tracks:string[]){}}});
  const recorder=createRecorder();
  await recorder.prepare("caller" as unknown as MediaStreamTrack);
  assert.equal(sources.get("caller"),mic);
  recorder.attach("agent" as unknown as MediaStreamTrack);
  assert.equal(sources.get("agent"),mix);
  recorder.mute(true);assert.equal(mic.gain.value,0);
  recorder.mute(false);assert.equal(mic.gain.value,1);
  recorder.attach("replacement" as unknown as MediaStreamTrack);
  assert(!sources.has("agent"));
  assert.equal(started,1);
  const file=await recorder.finish();
  assert.equal(file?.type,"audio/webm");
  assert.equal(await file?.text(),"offline fixture");
  assert.equal(await createRecorder().finish(),undefined);
  assert.equal(stopped,2);
  assert.equal(closed,2);
  console.log("Mock mixer, mute, reconnect, final chunk and cleanup passed.");
}
void run();
