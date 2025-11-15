/* chat.js — client-side AI chat UI + Gemini/Vertex call helper
   Security note: embedding API keys in client-side code is insecure. This demo stores the key in sessionStorage per-tab. Prefer a server-side proxy in production.

   This implementation uses Google Generative Language (Vertex AI) as an example.
   Endpoint example used: https://generativelanguage.googleapis.com/v1/models/text-bison-001:generate?key=API_KEY
   If you prefer a different endpoint/model, adjust `CALL_GEMINI` accordingly.
*/
(function(){
  const messagesEl = document.getElementById('messages');
  const input = document.getElementById('promptInput');
  const sendBtn = document.getElementById('sendBtn');
  const typingEl = document.getElementById('typingIndicator');
  const setKeyBtn = document.getElementById('setKey');
  const clearBtn = document.getElementById('clearChat');

  // utility: addMessage(role, text)
  function addMessage(role, text){
    const d = document.createElement('div'); d.className = 'msg '+(role==='user'?'user':'ai'); d.textContent = text; messagesEl.appendChild(d); messagesEl.parentElement.scrollTop = messagesEl.parentElement.scrollHeight; }

  // show typing indicator
  function setTyping(on){ typingEl.classList.toggle('hidden', !on); messagesEl.parentElement.scrollTop = messagesEl.parentElement.scrollHeight; }

  // get API key from sessionStorage, else prompt user
  function getApiKey(){ let k = sessionStorage.getItem('gemini_key'); if(!k){ k = prompt('Paste your Gemini / Vertex API key (it will be stored in session only):'); if(k) sessionStorage.setItem('gemini_key', k); } return k; }

  // public sendMessage
  async function sendMessage(){ const text = input.value.trim(); if(!text) return; addMessage('user', text); input.value='';
    // show typing
    setTyping(true);
    try{
      const ai = await callGemini(text);
      addMessage('ai', ai || 'Sorry, no response.');
    }catch(err){
      addMessage('ai', 'Error: '+ (err.message || String(err)) );
    }finally{ setTyping(false); }
  }

  // callGemini: performs POST to Vertex/GenAI endpoint using session API key
  async function callGemini(promptText){
    const apiKey = sessionStorage.getItem('gemini_key');
    if(!apiKey) throw new Error('No API key set. Click Set API Key and paste your key.');

    // Example: Google Vertex AI text-bison
    // endpoint: https://generativelanguage.googleapis.com/v1/models/text-bison-001:generate?key=API_KEY
    // request body: { "prompt": { "text": "..." } }

    const model = 'text-bison-001';
    const endpoint = `https://generativelanguage.googleapis.com/v1/models/${model}:generate?key=${encodeURIComponent(apiKey)}`;
    const body = {
      prompt: { text: promptText },
      temperature: 0.6,
      maxOutputTokens: 512
    };

    const res = await fetch(endpoint, { method:'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(body) });
    if(!res.ok){
      const txt = await res.text(); throw new Error('API error: '+res.status+' '+txt);
    }
    const data = await res.json();
    // data.candidates[0].content[0].text or data.output[0].content[0].text depending on API version
    // try common paths
    if(data.candidates && data.candidates[0] && data.candidates[0].content){
      // content is array of {text: ...}
      const parts = data.candidates[0].content.map(c=>c.text||'').join(''); return parts;
    }
    if(data.output && data.output[0] && data.output[0].content){
      const parts = data.output[0].content.map(c=>c.text||'').join(''); return parts;
    }
    // Fallback: stringify the response
    return JSON.stringify(data);
  }

  // UI bindings
  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keydown', (e)=>{ if(e.key==='Enter') sendMessage(); });
  setKeyBtn.addEventListener('click', ()=>{ const k = prompt('Paste your API key (session only):'); if(k){ sessionStorage.setItem('gemini_key', k); alert('Key saved to sessionStorage.'); } });
  clearBtn.addEventListener('click', ()=>{ if(confirm('Clear chat?')){ messagesEl.innerHTML=''; } });

  // Preload: optional friendly system message
  document.addEventListener('DOMContentLoaded', ()=>{
    addMessage('ai','Hi — I\'m here to support you. Ask anything or type how you feel.');
    // show saved chat from sessionStorage (optional)
    try{
      const saved = JSON.parse(sessionStorage.getItem('chat_history_v1')||'[]'); if(Array.isArray(saved) && saved.length){ saved.forEach(m=>addMessage(m.role,m.text)); }
    }catch(e){}
  });

  // Save chat messages to sessionStorage periodically
  setInterval(()=>{
    try{
      const nodes = Array.from(messagesEl.querySelectorAll('.msg')); const arr = nodes.map(n=>({ role: n.classList.contains('user')? 'user':'ai', text: n.textContent })); sessionStorage.setItem('chat_history_v1', JSON.stringify(arr));
    }catch(e){}
  }, 2500);

})();
