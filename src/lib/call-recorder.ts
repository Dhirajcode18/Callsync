// Mix both sources into one fixed stream. Adding tracks directly while recording
// can stop MediaRecorder, so replace only the source nodes on reconnect.
export function createRecorder(){
  const type=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(t=>MediaRecorder.isTypeSupported(t));
  if(!type)throw Error("Unsupported recording format");
  const context=new AudioContext();
  const ready=context.resume().catch(()=>false);
  const destination=context.createMediaStreamDestination();
  const microphone=context.createGain();
  microphone.connect(destination);
  let agent:MediaStreamAudioSourceNode|undefined;
  const chunks:Blob[]=[];
  let recorder:MediaRecorder|undefined;
  let failed=false;
  const source=(track:MediaStreamTrack)=>context.createMediaStreamSource(new MediaStream([track]));
  return {
    async prepare(mic:MediaStreamTrack){
      await ready;
      if(context.state!=="running")throw Error("Audio unavailable");
      source(mic).connect(microphone);
      recorder=new MediaRecorder(destination.stream,{mimeType:type,audioBitsPerSecond:64000});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=()=>{failed=true;};
    },
    mute(muted:boolean){microphone.gain.value=muted?0:1;},
    attach(track:MediaStreamTrack){
      agent?.disconnect();
      agent=source(track);
      agent.connect(destination);
      if(recorder?.state==="inactive")recorder.start(1000);
    },
    async finish(){
      try{
        const active=recorder;
        if(!active || active.state==="inactive")return;
        await new Promise<void>(resolve=>{
          const timeout=window.setTimeout(()=>{failed=true;resolve();},4000);
          active.onstop=()=>{window.clearTimeout(timeout);resolve();};
          active.stop();
        });
        if(!failed && chunks.length)return new Blob(chunks,{type:type.split(";")[0]});
      }finally{
        destination.stream.getTracks().forEach(t=>t.stop());
        void context.close();
      }
    },
  };
}
