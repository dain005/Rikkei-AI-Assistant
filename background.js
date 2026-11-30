let offscreenReady;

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
        const streamId=await chrome.tabCapture.getMediaStreamId({targetTabId:tab.id});
        await ensureOffscreen();
        const result=await chrome.runtime.sendMessage({
          target:"offscreen",
          type:"RIKKEI_OFFSCREEN_START",
          streamId,
          apiKey:message.apiKey
        });
        if(!result?.ok) throw new Error(result?.error||"Không khởi tạo được luồng âm thanh.");
        sendResponse({ok:true});
      }catch(error){sendResponse({ok:false,error:error.message})}
    })();
    return true;
  }
  if(message?.type==="RIKKEI_STOP_CAPTURE"){
    chrome.runtime.sendMessage({target:"offscreen",type:"RIKKEI_OFFSCREEN_STOP"})
      .then(result=>sendResponse(result||{ok:false,error:"Không nhận được phản hồi từ bộ thu âm."}))
      .catch(error=>sendResponse({ok:false,error:error.message}));
    return true;
  }
});
