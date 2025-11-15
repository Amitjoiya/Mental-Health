import { onAuthChanged, logoutUser, getCurrentUser } from './firebase.js';

// Show/hide login/logout in header and redirect to login if no user on pages that require auth
const hdrLogout = document.getElementById('hdrLogout');
const hdrLogin = document.getElementById('hdrLogin');
const hdrSignup = document.getElementById('hdrSignup');

onAuthChanged(user=>{
  if(user){
    // show logout, hide signup/login
    if(hdrLogout) hdrLogout.style.display='inline-flex';
    if(hdrLogin) hdrLogin.style.display='none';
    if(hdrSignup) hdrSignup.style.display='none';
    // if currently on login/signup page, go home
    if(window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('signup.html')){
      window.location.href = 'index.html';
    }
  } else {
    if(hdrLogout) hdrLogout.style.display='none';
    if(hdrLogin) hdrLogin.style.display='inline-flex';
    if(hdrSignup) hdrSignup.style.display='inline-flex';
    // If on index.html and not authenticated, redirect to login
    if(window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/') ){ window.location.href = 'login.html'; }
  }
});

if(hdrLogout){ hdrLogout.addEventListener('click', async ()=>{ await logoutUser(); window.location.href='login.html'; }); }

// Redirect guard for pages that require login (optional). If on index.html we allow viewing but for pages like journal/mood/chat/dashboard, they manage their own redirects.

// If you want to force login on home uncomment below:
// onAuthChanged(user=>{ if(!user && window.location.pathname.endsWith('index.html')) window.location.href='login.html'; });
