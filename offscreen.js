let recorder=null;
let recordedChunks=[];
let mediaStream=null;
let audioContext=null;
let apiKey="";

function notifyPopup(message){
  chrome.runtime.sendMessage(message).catch(()=>{});
}

async function startCapture(streamId,key,playing){
  if(recorder&&(recorder.state==="recording"||recorder.state==="paused")) throw new Error("Đang có một phiên thu âm.");
  apiKey=key;
  recordedChunks=[];
  mediaStream=await navigator.mediaDevices.getUserMedia({
    audio:{
      mandatory:{
        chromeMediaSource:"tab",
        chromeMediaSourceId:streamId
      }
    },
    video:false
  });
  audioContext=new AudioContext();
  const source=audioContext.createMediaStreamSource(mediaStream);
  source.connect(audioContext.destination);
  const mimeType=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
    ?"audio/webm;codecs=opus":"audio/webm";
  recorder=new MediaRecorder(mediaStream,{mimeType});
  recorder.ondataavailable=event=>{
    if(event.data?.size) recordedChunks.push(event.data);
  };
  recorder.onerror=event=>{
    notifyPopup({type:"RIKKEI_TRANSCRIPTION_DONE",error:event.error?.message||"Lỗi ghi âm."});
  };
  recorder.onstop=transcribeRecording;
  recorder.start(1000);
  if(!playing) recorder.pause();
  return {ok:true};
}

async function transcribeRecording(){
  try{
    const blob=new Blob(recordedChunks,{type:recorder?.mimeType||"audio/webm"});
    recordedChunks=[];
    if(!blob.size) throw new Error("Không thu được âm thanh. Hãy kiểm tra video có đang phát tiếng không.");
    if(blob.size>25*1024*1024) throw new Error("Bản ghi vượt quá 25 MB. Hãy chia video thành các đoạn ngắn hơn rồi thử lại.");
    const form=new FormData();
    form.append("file",blob,"rikkei-lecture.webm");
    form.append("model","gpt-4o-mini-transcribe");
    form.append("language","vi");
    const response=await fetch("https://api.openai.com/v1/audio/transcriptions",{
      method:"POST",
      headers:{"Authorization":"Bearer "+apiKey},
      body:form
    });
    const result=await response.json();
    if(!response.ok) throw new Error(result.error?.message||"OpenAI phiên âm gặp lỗi ("+response.status+").");
    const transcript=(result.text||"").trim();
    if(!transcript) throw new Error("Không nhận diện được lời giảng trong bản ghi.");
    await chrome.storage.local.set({latestTranscript:transcript});
    notifyPopup({type:"RIKKEI_TRANSCRIPTION_DONE",transcript});
  }catch(error){
    notifyPopup({type:"RIKKEI_TRANSCRIPTION_DONE",error:error.message});
  }finally{
    if(mediaStream) mediaStream.getTracks().forEach(track=>track.stop());
    if(audioContext){await audioContext.close().catch(()=>{});audioContext=null}
    mediaStream=null;
    recorder=null;
    apiKey="";
  }
}

chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.target!=="offscreen") return;
  if(message.type==="RIKKEI_OFFSCREEN_START"){
    startCapture(message.streamId,message.apiKey,message.playing)
      .then(sendResponse)
      .catch(error=>sendResponse({ok:false,error:error.message}));
    return true;
  }
  if(message.type==="RIKKEI_OFFSCREEN_PAUSE"){
    if(recorder?.state==="recording") recorder.pause();
    return false;
  }
  if(message.type==="RIKKEI_OFFSCREEN_RESUME"){
    if(recorder?.state==="paused") recorder.resume();
    return false;
  }
  if(message.type==="RIKKEI_OFFSCREEN_STOP"){
    if(!recorder||(recorder.state!=="recording"&&recorder.state!=="paused")){
      sendResponse({ok:false,error:"Hiện không có phiên thu âm nào đang chạy."});
      return;
    }
    recorder.stop();
    sendResponse({ok:true});
    return false;
  }
});
