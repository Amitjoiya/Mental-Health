// firebase.js (ES module)
// Placeholder Firebase initialization and helper functions for Firestore + Auth
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js';
import { getFirestore, collection, doc, addDoc, setDoc, getDocs, query, orderBy } from 'https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js';

const firebaseConfig = {
   apiKey: "AIzaSyA1n6KHddfwcVUW7TenBWIHq3vpVCobi-I",
  authDomain: "mental-health-27102.firebaseapp.com",
  projectId: "mental-health-27102",
  // storageBucket typically ends with .appspot.com — if you see storage-related errors, update this in the Firebase console
  storageBucket: "mental-health-27102.appspot.com",
  messagingSenderId: "845204803524",
  appId: "1:845204803524:web:c08e8701e10878f82d1e91",
  measurementId: "G-NR59W93GHL"
};

// Basic validation to catch missing/wrong config early and give actionable guidance
function validateFirebaseConfig(cfg){
  const required = ['apiKey','authDomain','projectId','appId'];
  const missing = required.filter(k=>!cfg[k]);
  if(missing.length){
    console.error('Firebase config is missing keys:', missing);
    throw new Error(`Firebase config incomplete. Make sure your web app config (apiKey, authDomain, projectId, appId) is set in assets/js/firebase.js.`);
  }
}

validateFirebaseConfig(firebaseConfig);

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Auth helpers
export function signupUser(email, password){
  return createUserWithEmailAndPassword(auth, email, password).catch(err=>{
    // Provide a clearer message for the common misconfiguration
    if(err && err.code === 'auth/configuration-not-found'){
      console.error('Firebase Auth configuration not found:', err);
      throw new Error('Authentication configuration not found. Open the Firebase Console → Authentication → Sign-in method and enable the Email/Password provider. Also add your development domain (e.g. localhost) under Authorized domains.');
    }
    throw err;
  });
}
export function loginUser(email, password){
  return signInWithEmailAndPassword(auth, email, password).catch(err=>{
    if(err && err.code === 'auth/configuration-not-found'){
      console.error('Firebase Auth configuration not found:', err);
      throw new Error('Authentication configuration not found. In Firebase Console → Authentication → Sign-in method enable Email/Password and add your domain to Authorized domains (e.g. localhost).');
    }
    throw err;
  });
}
export function logoutUser(){
  return signOut(auth);
}
export function onAuthChanged(cb){
  return onAuthStateChanged(auth, cb);
}
export function getCurrentUser(){
  return auth.currentUser;
}

// Firestore helpers
function userDocRef(uid){
  return doc(db, 'users', uid);
}
export async function saveMoodToDB(moodObj){
  const user = auth.currentUser;
  if(!user) throw new Error('Not authenticated');
  const col = collection(userDocRef(user.uid), 'moods');
  return await addDoc(col, moodObj);
}
export async function saveJournalToDB(journalObj){
  const user = auth.currentUser;
  if(!user) throw new Error('Not authenticated');
  const col = collection(userDocRef(user.uid), 'journals');
  return await addDoc(col, journalObj);
}
export async function getMoodHistory(){
  const user = auth.currentUser;
  if(!user) throw new Error('Not authenticated');
  const col = collection(userDocRef(user.uid), 'moods');
  const q = query(col, orderBy('timestamp', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}
export async function getJournalEntries(){
  const user = auth.currentUser;
  if(!user) throw new Error('Not authenticated');
  const col = collection(userDocRef(user.uid), 'journals');
  const q = query(col, orderBy('timestamp', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}
export async function saveAIChatMessage(messageObj){
  const user = auth.currentUser;
  if(!user) throw new Error('Not authenticated');
  const col = collection(userDocRef(user.uid), 'chatHistory');
  return await addDoc(col, messageObj);
}
export async function getAIChatHistory(){
  const user = auth.currentUser;
  if(!user) throw new Error('Not authenticated');
  const col = collection(userDocRef(user.uid), 'chatHistory');
  const q = query(col, orderBy('timestamp', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}
