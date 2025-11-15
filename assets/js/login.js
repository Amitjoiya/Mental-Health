import { loginUser, onAuthChanged } from './firebase.js';
const emailEl = document.getElementById('email');
const passEl = document.getElementById('password');
const btn = document.getElementById('loginBtn');
const msg = document.getElementById('msg');

btn.addEventListener('click', async ()=>{
  const email = emailEl.value.trim(); const password = passEl.value.trim();
  if(!email || !password){ msg.style.display='block'; msg.textContent='Enter email and password'; return; }
  try{
    await loginUser(email,password);
    window.location.href = 'index.html';
  }catch(e){ msg.style.display='block'; msg.textContent = e.message }
});

// optional: if already logged in, redirect
onAuthChanged(user=>{ if(user) window.location.href='index.html'; });
