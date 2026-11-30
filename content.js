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

chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.type==="RIKKEI_COLLECT_PAGE") sendResponse(collectPage());
  return true;
});