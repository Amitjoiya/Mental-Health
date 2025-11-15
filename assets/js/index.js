/*
  Agora Video Call integration
  - Implements join/leave, publish/unpublish, subscribe to remote users
  - Keeps all state inside an IIFE to avoid global pollution
  - Reads App ID, Channel, Token from inputs in the DOM
*/
(function(){
  // Create the Agora client with specified config (mode: 'rtc', codec: 'vp8')
  const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
  const config = { mode: 'rtc', codec: 'vp8' };

  // State
  let appId = '';
  let channel = '';
  let token = '';
  let uid = null; // will be set by Agora when joining with null uid
  const localTracks = { audioTrack: null, videoTrack: null };
  const remoteUsers = {}; // map uid -> user

  // DOM elements
  const $appId = document.getElementById('appIdInput');
  const $channel = document.getElementById('channelInput');
  const $token = document.getElementById('tokenInput');
  const $join = document.getElementById('joinBtn');
  const $leave = document.getElementById('leaveBtn');
  const $mic = document.getElementById('micBtn');
  const $cam = document.getElementById('camBtn');
  const $localPlayer = document.getElementById('local-player');
  const $remoteList = document.getElementById('remote-playerlist');

  // Basic safety: do nothing if DOM not ready or elements missing
  if (!$join || !$leave || !$localPlayer || !$remoteList) {
    console.warn('Agora index.js: required DOM elements not found. Skipping Agora setup.');
    return;
  }

  // Utility: set button states
  function setJoinedState(joined){
    $join.disabled = joined;
    $leave.disabled = !joined;
    $mic.disabled = !joined;
    $cam.disabled = !joined;
  }

  // Utility: create remote player container
  function createRemoteContainer(uid){
    const id = `player-${uid}`;
    if (document.getElementById(id)) return document.getElementById(id);
    const container = document.createElement('div');
    container.id = id;
    container.className = 'remote-player fade-in';
    container.setAttribute('data-uid', uid);
    // placeholder for when video not available
    const placeholder = document.createElement('div');
    placeholder.className = 'placeholder';
    placeholder.textContent = `Remote: ${uid}`;
    container.appendChild(placeholder);
    $remoteList.appendChild(container);
    return container;
  }

  // Remove remote container with fade-out
  function removeRemoteContainer(uid){
    const el = document.getElementById(`player-${uid}`);
    if (!el) return;
    el.classList.remove('fade-in');
    el.classList.add('fade-out');
    // remove after animation
    setTimeout(()=>{ if (el && el.parentNode) el.parentNode.removeChild(el); }, 260);
  }

  // Handle remote user published
  async function handleUserPublished(user, mediaType){
    try {
      await client.subscribe(user, mediaType);
      // Save in map
      remoteUsers[user.uid] = user;

      if (mediaType === 'video'){
        const container = createRemoteContainer(user.uid);
        // remove placeholder
        const ph = container.querySelector('.placeholder'); if (ph) ph.remove();
        // play remote video track inside container
        user.videoTrack && user.videoTrack.play(container);
      }

      if (mediaType === 'audio'){
        // play remote audio track directly (no element needed)
        user.audioTrack && user.audioTrack.play();
      }
    } catch (err){
      console.error('subscribe failed', err);
    }
  }

  // Handle remote user unpublished
  function handleUserUnpublished(user){
    // remove from map and DOM
    delete remoteUsers[user.uid];
    // stop any tracks if present
    try { user.videoTrack && user.videoTrack.stop(); } catch(e){}
    try { user.audioTrack && user.audioTrack.stop && user.audioTrack.stop(); } catch(e){}
    removeRemoteContainer(user.uid);
  }

  // Join channel: read inputs, join, create/publish local tracks
  async function join(){
    appId = $appId.value && $appId.value.trim();
    channel = $channel.value && $channel.value.trim();
    token = $token.value && $token.value.trim();

    if (!appId || !channel){
      alert('Please enter App ID and Channel name');
      return;
    }

    setJoinedState(true);
    $join.textContent = 'Joining...';

    try{
      // Join the channel. If token is empty, pass null.
      uid = await client.join(appId, channel, token || null, null);
      console.log('Joined channel', channel, 'with uid', uid);

      // Create local audio and video tracks. Browser will prompt for permissions.
      localTracks.audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      localTracks.videoTrack = await AgoraRTC.createCameraVideoTrack();

      // Play local video track in the local player element (clears any placeholder)
      $localPlayer.innerHTML = '';
      localTracks.videoTrack.play($localPlayer);

      // Publish local tracks to the channel
      await client.publish(Object.values(localTracks));
      console.log('Published local tracks');

      // Wire up remote user events
      client.on('user-published', handleUserPublished);
      client.on('user-unpublished', handleUserUnpublished);

      $join.textContent = 'Joined';
      setJoinedState(true);
      $mic.textContent = 'Mute';
      $cam.textContent = 'Hide Cam';

    } catch(err){
      console.error('Failed to join channel', err);
      alert('Join failed: '+(err.message || err));
      setJoinedState(false);
      $join.textContent = 'Join';
    }
  }

  // Leave channel: stop and close tracks, leave client, cleanup UI
  async function leave(){
    try{
      // stop and close local tracks
      if (localTracks.audioTrack) {
        try{ await localTracks.audioTrack.stop(); } catch(e){}
        try{ localTracks.audioTrack.close(); } catch(e){}
        localTracks.audioTrack = null;
      }
      if (localTracks.videoTrack) {
        try{ await localTracks.videoTrack.stop(); } catch(e){}
        try{ localTracks.videoTrack.close(); } catch(e){}
        localTracks.videoTrack = null;
      }

      // remove remote users UI
      Object.keys(remoteUsers).forEach(uid => removeRemoteContainer(uid));

      // leave the channel
      await client.leave();
      console.log('Left channel');

      // cleanup event listeners
      client.off('user-published', handleUserPublished);
      client.off('user-unpublished', handleUserUnpublished);

      // clear local player
      $localPlayer.innerHTML = '';

      setJoinedState(false);
      $join.textContent = 'Join';
    } catch(err){
      console.error('Error during leave', err);
    }
  }

  // Toggle microphone (enable/disable audio track)
  async function toggleMic(){
    if (!localTracks.audioTrack) return;
    const enabled = localTracks.audioTrack.isEnabled();
    try{
      localTracks.audioTrack.setEnabled(!enabled);
      $mic.textContent = enabled ? 'Unmute' : 'Mute';
    } catch(err){
      console.warn('toggle mic failed', err);
    }
  }

  // Toggle camera (enable/disable video track)
  async function toggleCam(){
    if (!localTracks.videoTrack) return;
    const enabled = localTracks.videoTrack.isEnabled();
    try{
      localTracks.videoTrack.setEnabled(!enabled);
      $cam.textContent = enabled ? 'Show Cam' : 'Hide Cam';
    } catch(err){
      console.warn('toggle cam failed', err);
    }
  }

  // Attach UI handlers
  $join.addEventListener('click', join);
  $leave.addEventListener('click', leave);
  $mic.addEventListener('click', toggleMic);
  $cam.addEventListener('click', toggleCam);

  // Initialize button states
  setJoinedState(false);

  // Quick helper: fetch token from token server if token input is empty
  async function fetchTokenForChannel(ch){
    try{
      const resp = await fetch(`http://127.0.0.1:3001/rtc-token?channel=${encodeURIComponent(ch)}`);
      if (!resp.ok) throw new Error('Token server returned '+resp.status);
      const data = await resp.json();
      return data.token || '';
    } catch(err){
      console.warn('Failed to fetch token', err);
      return '';
    }
  }

  // Optional: when user focuses channel input, if token empty, try fetching token automatically on join
  // Modify join to try token fetch when token input is blank
  const originalJoin = join;
  async function joinWithAutoToken(){
    // if token field empty, try token server first
    if ((!$token.value || !$token.value.trim()) && $channel.value && $channel.value.trim()){
      const t = await fetchTokenForChannel($channel.value.trim());
      if (t) $token.value = t;
    }
    return originalJoin();
  }
  $join.removeEventListener && $join.removeEventListener('click', join);
  $join.addEventListener('click', joinWithAutoToken);

  // Expose a tiny debug helper if needed (non-enumerable)
  Object.defineProperty(window, '__agoraDebug', { value: { client, localTracks, remoteUsers }, writable:false, configurable:true });
})();
