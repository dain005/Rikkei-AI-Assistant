function readCaptions(){
  const lines=[];
  for(const video of document.querySelectorAll("video")){
    for(const track of video.textTracks){
      try{
        track.mode="hidden";
        for(const cue of track.cues||[]){
          const value=cue.text?.trim();
          if(value) lines.push(value);
        }
      }catch(error){}
    }
  }
  return [...new Set(lines)].join("\n");
}

function collectPage(){
  const clone=document.body.cloneNode(true);
  clone.querySelectorAll("script,style,noscript,svg,nav,footer,header,button,input,textarea").forEach(node=>node.remove());
  const pageText=(clone.innerText||clone.textContent||"").replace(/\n{3,}/g,"\n\n").trim().slice(0,30000);
  return {
    title:document.title,
    url:location.href,
    pageText,
    captions:readCaptions(),
    selectedText:window.getSelection()?.toString().trim()||""
  };
}

function isVideoPlaying(){
  return [...document.querySelectorAll("video")].some(video=>!video.paused&&!video.ended&&video.readyState>=2);
}

function watchVideo(video){
  if(video.dataset.rikkeiAudioWatcher) return;
  video.dataset.rikkeiAudioWatcher="1";
  const update=()=>chrome.runtime.sendMessage({
    type:"RIKKEI_VIDEO_PLAYBACK",
    playing:isVideoPlaying()
  }).catch(()=>{});
  ["play","playing","pause","ended","emptied"].forEach(event=>video.addEventListener(event,update));
}

document.querySelectorAll("video").forEach(watchVideo);
new MutationObserver(()=>{
  document.querySelectorAll("video").forEach(watchVideo);
}).observe(document.documentElement,{childList:true,subtree:true});

chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.type==="RIKKEI_COLLECT_PAGE") sendResponse(collectPage());
  if(message?.type==="RIKKEI_VIDEO_STATE") sendResponse({playing:isVideoPlaying()});
  return true;
});
