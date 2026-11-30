const apiKeyInput=document.getElementById("apiKey");
const saveKeyButton=document.getElementById("saveKey");
const readPageButton=document.getElementById("readPage");
const askButton=document.getElementById("ask");
const questionInput=document.getElementById("question");
const answerBox=document.getElementById("answer");
const messageBox=document.getElementById("message");
const pageStatus=document.getElementById("pageStatus");
const copyAnswerButton=document.getElementById("copyAnswer");
const startRecordingButton=document.getElementById("startRecording");
const stopRecordingButton=document.getElementById("stopRecording");
const recordStatus=document.getElementById("recordStatus");
let lessonContext="";

function setMessage(value){messageBox.textContent=value}
function setBusy(button,busy,label){
  button.disabled=busy;
  if(busy){button.dataset.originalText=button.textContent;button.textContent=label}
  else button.textContent=button.dataset.originalText||button.textContent;
}
async function getApiKey(){
  const data=await chrome.storage.local.get("openaiApiKey");
  return data.openaiApiKey||"";
}
async function getPageData(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.id) throw new Error("Không tìm thấy tab đang mở.");
  try{return await chrome.tabs.sendMessage(tab.id,{type:"RIKKEI_COLLECT_PAGE"})}
  catch(error){throw new Error("Không đọc được trang. Hãy mở một trang LMS Rikkei rồi thử lại.")}
}

saveKeyButton.addEventListener("click",async()=>{
  const key=apiKeyInput.value.trim();
  if(!key){setMessage("Hãy nhập API key trước.");return}
  await chrome.storage.local.set({openaiApiKey:key});
  setMessage("Đã lưu API key trên trình duyệt này.");
});

startRecordingButton.addEventListener("click",async()=>{
  try{
    const apiKey=await getApiKey();
    if(!apiKey) throw new Error("Hãy nhập và lưu OpenAI API key trước.");
    startRecordingButton.disabled=true;
    setMessage("Đang khởi tạo thu âm thanh tab...");
    const result=await chrome.runtime.sendMessage({type:"RIKKEI_START_CAPTURE",apiKey});
    if(!result?.ok) throw new Error(result?.error||"Không thể bắt đầu ghi âm.");
    recordStatus.textContent="Đang nghe video";
    stopRecordingButton.disabled=false;
    setMessage("Đang thu âm. Hãy phát video bài giảng, sau đó nhấn Dừng và phiên âm.");
  }catch(error){setMessage(error.message);startRecordingButton.disabled=false}
});

stopRecordingButton.addEventListener("click",async()=>{
  stopRecordingButton.disabled=true;
  recordStatus.textContent="Đang phiên âm...";
  setMessage("Đang hoàn tất bản ghi và gửi âm thanh để phiên âm. Đừng đóng Chrome.");
  try{
    const result=await chrome.runtime.sendMessage({type:"RIKKEI_STOP_CAPTURE"});
    if(!result?.ok) throw new Error(result?.error||"Không thể dừng bản ghi.");
    startRecordingButton.disabled=false;
  }catch(error){setMessage(error.message);recordStatus.textContent="Có lỗi";startRecordingButton.disabled=false}
});

chrome.runtime.onMessage.addListener(message=>{
  if(message?.type==="RIKKEI_TRANSCRIPTION_DONE"){
    recordStatus.textContent="Đã có transcript";
    stopRecordingButton.disabled=true;
    startRecordingButton.disabled=false;
    if(message.transcript){
      chrome.storage.local.set({latestTranscript:message.transcript});
      lessonContext+="\n\nBẢN PHIÊN ÂM VIDEO:\n"+message.transcript;
      pageStatus.textContent="Đã có transcript video";
      setMessage("Đã phiên âm video. Anh có thể đặt câu hỏi về nội dung bài giảng.");
    }else setMessage(message.error||"Không nhận được transcript.");
  }
});

readPageButton.addEventListener("click",async()=>{
  setBusy(readPageButton,true,"Đang đọc...");
  setMessage("Đang thu thập nội dung trang LMS...");
  try{
    const data=await getPageData();
    const saved=await chrome.storage.local.get("latestTranscript");
    lessonContext=[
      "TIÊU ĐỀ: "+data.title,
      "URL: "+data.url,
      "NỘI DUNG BÀI HỌC:",
      data.pageText,
      data.captions?"PHỤ ĐỀ VIDEO:\n"+data.captions:"",
      saved.latestTranscript?"BẢN PHIÊN ÂM VIDEO:\n"+saved.latestTranscript:""
    ].filter(Boolean).join("\n\n");
    pageStatus.textContent=lessonContext.length+" ký tự đã đọc";
    if(data.selectedText&&!questionInput.value.trim()) questionInput.value=data.selectedText;
    setMessage("Đã đọc nội dung trang và transcript đã lưu. Anh có thể đặt câu hỏi.");
  }catch(error){setMessage(error.message)}
  finally{setBusy(readPageButton,false)}
});

async function askAI(){
  const apiKey=await getApiKey();
  if(!apiKey) throw new Error("Hãy nhập và lưu OpenAI API key trước.");
  const question=questionInput.value.trim();
  if(!question&&!lessonContext) throw new Error("Hãy đọc bài học hoặc nhập câu hỏi trước.");
  const prompt=[
    "Bạn là trợ lý học tập trên LMS Rikkei. Trả lời bằng tiếng Việt, rõ ràng và dễ hiểu.",
    "Dựa vào transcript và tài liệu được cung cấp để giải thích. Nếu có câu hỏi trắc nghiệm luyện tập, nêu đáp án đề xuất và giải thích. Nếu thiếu dữ kiện, nói rõ, không tự bịa.",
    "Chỉ hỗ trợ học và luyện tập, không tự động nộp bài thi chính thức.",
    "",
    "NGỮ CẢNH BÀI HỌC:",
    lessonContext||"(Chưa đọc được nội dung bài học.)",
    "",
    "CÂU HỎI:",
    question||"Hãy tóm tắt bài học và nêu các ý quan trọng cần nhớ."
  ].join("\n");
  const response=await fetch("https://api.openai.com/v1/chat/completions",{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+apiKey},
    body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"user",content:prompt}],temperature:0.2})
  });
  const result=await response.json();
  if(!response.ok) throw new Error(result.error?.message||"OpenAI API gặp lỗi ("+response.status+").");
  return result.choices?.[0]?.message?.content||"AI chưa trả về nội dung.";
}

askButton.addEventListener("click",async()=>{
  setBusy(askButton,true,"Đang phân tích...");
  answerBox.textContent="Đang gửi nội dung cho AI...";
  setMessage("Đang phân tích bài học và câu hỏi...");
  try{
    answerBox.textContent=await askAI();
    setMessage("Hoàn tất. Hãy đối chiếu lời giải với tài liệu.");
  }catch(error){
    answerBox.textContent="Chưa thể tạo câu trả lời.";
    setMessage(error.message);
  }finally{setBusy(askButton,false)}
});

copyAnswerButton.addEventListener("click",async()=>{
  await navigator.clipboard.writeText(answerBox.textContent);
  setMessage("Đã sao chép câu trả lời.");
});

(async()=>{apiKeyInput.value=await getApiKey()})();
