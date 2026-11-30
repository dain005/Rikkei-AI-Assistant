let offscreenReady;
let captureTabId=null;

async function ensureOffscreen(){
  const url=chrome.runtime.getURL("offscreen.html");
  const contexts=await chrome.runtime.getContexts({contextTypes:["OFFSCREEN_DOCUMENT"],documentUrls:[url]});
  if(contexts.length) return;
  if(!offscreenReady){
    offscreenReady=chrome.offscreen.createDocument({
      url:"offscreen.html",
      reasons:["USER_MEDIA"],
      justification:"Thu âm thanh tab LMS theo yêu cầu của người dùng để tạo transcript bài giảng."
    });
  }
  await offscreenReady;
  offscreenReady=null;
}

chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.type==="RIKKEI_START_CAPTURE"){
    (async()=>{
      try{
        const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});
        if(!tab?.id) throw new Error("Không tìm thấy tab đang mở.");
        const videoState=await chrome.tabs.sendMessage(tab.id,{type:"RIKKEI_VIDEO_STATE"}).catch(()=>({playing:true}));
        const streamId=await chrome.tabCapture.getMediaStreamId({targetTabId:tab.id});
        await ensureOffscreen();
        const result=await chrome.runtime.sendMessage({
          target:"offscreen",
          type:"RIKKEI_OFFSCREEN_START",
          streamId,
          apiKey:message.apiKey,
          playing:videoState.playing
        });
        if(!result?.ok) throw new Error(result?.error||"Không khởi tạo được luồng âm thanh.");
        captureTabId=tab.id;
        await chrome.storage.session.set({rikkeiCaptureTabId:tab.id});
        sendResponse({ok:true});
      }catch(error){captureTabId=null;sendResponse({ok:false,error:error.message})}
    })();
    return true;
  }
  if(message?.type==="RIKKEI_VIDEO_PLAYBACK"){
    (async()=>{
      const saved=await chrome.storage.session.get("rikkeiCaptureTabId");
      const activeCaptureTabId=captureTabId??saved.rikkeiCaptureTabId;
      if(sender.tab?.id!==activeCaptureTabId) return;
      await chrome.runtime.sendMessage({
        target:"offscreen",
        type:message.playing?"RIKKEI_OFFSCREEN_RESUME":"RIKKEI_OFFSCREEN_PAUSE"
      }).catch(()=>{});
    })();
  }
  if(message?.type==="RIKKEI_STOP_CAPTURE"){
    chrome.runtime.sendMessage({target:"offscreen",type:"RIKKEI_OFFSCREEN_STOP"})
      .then(async result=>{
        if(result?.ok){
          captureTabId=null;
          await chrome.storage.session.remove("rikkeiCaptureTabId");
        }
        sendResponse(result||{ok:false,error:"Không nhận được phản hồi từ bộ thu âm."});
      })
      .catch(error=>sendResponse({ok:false,error:error.message}));
    return true;
  }
});
