/* main.js — navigation helpers and simple landing animation */
function goHome(){
  // optional landing animation hook
  if(location.pathname.endsWith('index.html') || location.pathname.endsWith('/')){
    document.documentElement.classList.add('landing-fade');
    setTimeout(()=>document.documentElement.classList.remove('landing-fade'),900);
  } else {
    window.location.href = 'index.html';
  }
}
function openMoodGalaxy(){ window.location.href = 'mood.html'; }
function goJournalGarden(){ window.location.href = 'journal.html'; }
function goBreathe(){ window.location.href = 'breathe.html'; }
function goRelax(){ window.location.href = 'relax.html'; }
function goSafeRoom(){ window.location.href = 'crisis.html'; }
function goDashboard(){ window.location.href = 'dashboard.html'; }

// small helper to gracefully attach handlers to elements by id
function on(id, evt, fn){ const el = document.getElementById(id); if(el) el.addEventListener(evt, fn); }

// attach basic handlers if present on index.html
document.addEventListener('DOMContentLoaded', ()=>{
  // Intro plays only once per tab/session. If sessionStorage flag set, skip intro.
  try{
    const intro = document.getElementById('introScreen');
    const main = document.getElementById('mainContent');
    const played = sessionStorage.getItem('introPlayed');
    if(played){
      // hide intro immediately and ensure main content is visible
      if(intro) intro.style.display = 'none';
      if(main){ main.style.opacity = 1; main.style.animation = 'none'; }
    } else if(intro){
      // when intro finishes (fade out animation), mark as played and hide it
      const handler = (e)=>{
        // react to the introFadeOut animation end (or final animation)
        if(e.animationName === 'introFadeOut'){
          try{ sessionStorage.setItem('introPlayed','1'); }catch(_){}
          // hide intro after a short delay to allow visibility change
          setTimeout(()=>{ if(intro) intro.style.display='none'; if(main) main.style.opacity=1; }, 60);
          intro.removeEventListener('animationend', handler);
        }
      };
      intro.addEventListener('animationend', handler);
    }
  }catch(e){/* ignore storage errors */}

  // Attach navigation handlers
  on('btnMood', 'click', openMoodGalaxy);
  on('btnJournal', 'click', goJournalGarden);
  on('btnBreathe', 'click', goBreathe);
  on('btnRelax', 'click', goRelax);
  on('btnSafe', 'click', goSafeRoom);
  on('btnDashboard', 'click', goDashboard);
  on('btnGame', 'click', ()=>{ window.location.href = 'game.html'; });
});
