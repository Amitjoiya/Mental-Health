import { signupUser } from './firebase.js';

const emailEl = document.getElementById('email');
const passEl = document.getElementById('password');
const btn = document.getElementById('signupBtn');
const msg = document.getElementById('msg');

btn.addEventListener('click', async ()=>{
  const email = emailEl.value.trim(); const password = passEl.value.trim();
  if(!email || !password){ msg.style.display='block'; msg.textContent='Enter email and password'; return; }
  try{
    await signupUser(email,password);
    // redirect to index
    window.location.href = 'index.html';
  }catch(e){ msg.style.display='block'; msg.textContent = e.message }
});
