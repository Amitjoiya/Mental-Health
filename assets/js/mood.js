/* mood.js - mood page interactions */
import { saveMoodToDB, getCurrentUser } from './firebase.js';

const planets = Array.from(document.querySelectorAll('.planet'));
const confirm = document.getElementById('moodConfirm');

function moodPlanetPop(el, mood){
  el.animate([{transform:'scale(1)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:500,easing:'cubic-bezier(.2,.8,.2,1)'});
  for(let i=0;i<18;i++){
    const p = document.createElement('div'); p.className='m-pop';
    p.style.position='absolute'; p.style.width='8px'; p.style.height='8px'; p.style.borderRadius='50%';
    p.style.left = (el.offsetLeft + el.clientWidth/2) + 'px'; p.style.top = (el.offsetTop + el.clientHeight/2) + 'px';
    p.style.background = getColor(mood); p.style.pointerEvents='none'; document.body.appendChild(p);
    const dx = (Math.random()-0.5)*220; const dy = (Math.random()-1.2)*220;
    p.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:`translate(${dx}px,${dy}px) scale(.2)`}],{duration:700+Math.random()*400,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish = ()=>p.remove();
  }
}

function getColor(m){return ({joy:'#ffd166',calm:'#74c0fc',neutral:'#9aa0a6',sad:'#b388ff',anxiety:'#ff6b6b'})[m]||'#ffffff'}

planets.forEach(p=>{
  p.addEventListener('click', async ()=>{
    const mood = p.dataset.mood;
    const user = getCurrentUser();
    if(!user){ alert('Please login to save your mood'); window.location.href='login.html'; return; }
    try{
      await saveMoodToDB({ mood, timestamp: Date.now() });
      moodPlanetPop(p,mood);
      confirm.textContent = `Saved: ${mood} — thank you!`;
      confirm.style.opacity = 1; confirm.style.transform = 'translateY(0)';
      setTimeout(()=>{confirm.style.opacity = 0; confirm.style.transform='translateY(6px)';},1500);
      setTimeout(()=>window.location.href='dashboard.html',900);
    }catch(e){ console.error(e); alert('Save failed: '+e.message); }
  });
});
