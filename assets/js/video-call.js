// video-call.js — isolated Agora Web SDK logic
// Uses Agora Web SDK NG (AgoraRTC) loaded via CDN in video.html

(() => {
  const APP_TOKEN_ENDPOINT = 'http://127.0.0.1:3001/rtc-token'; // token server

  // Local state inside closure (no globals)
  let client = null;
  let localAudioTrack = null;
  let localVideoTrack = null;
  let joined = false;

  // UI refs
  const get = id => document.getElementById(id);
  const joinBtn = get('joinBtn');
  const leaveBtn = get('leaveBtn');
  const muteAudioBtn = get('muteAudioBtn');
  const muteVideoBtn = get('muteVideoBtn');
  const channelInput = get('channelInput');
  const localPlayer = get('local-player');
  const remoteList = get('remote-playerlist');

  function createRemotePlayerContainer(uid) {
    const id = `remote-player-${uid}`;
    if (document.getElementById(id)) return document.getElementById(id);
    const div = document.createElement('div');
    div.className = 'vc-remote video-box vc-animate-in';
    div.id = id;
    const label = document.createElement('div');
    label.className = 'vc-label';
    label.innerText = `User ${uid}`;
    div.appendChild(label);
    const player = document.createElement('div');
    player.className = 'vc-player';
    player.id = `player-${uid}`;
    div.appendChild(player);
    remoteList.appendChild(div);
    return div;
  }

  async function joinCall() {
    if (joined) return;
    const channel = (channelInput.value || 'mindscape-call').trim();

    try {
      // request token from our Agora token server
      const resp = await fetch(`${APP_TOKEN_ENDPOINT}?channel=${encodeURIComponent(channel)}`);
      if (!resp.ok) throw new Error('Token request failed');
      const data = await resp.json();
      const token = data.token;
      const appId = data.appId;

      client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

      // subscribe to remote users
      client.on('user-published', async (user, mediaType) => {
        await client.subscribe(user, mediaType);
        if (mediaType === 'video') {
          const remoteContainer = createRemotePlayerContainer(user.uid);
          user.videoTrack.play(remoteContainer.querySelector('.vc-player') || remoteContainer);
        }
        if (mediaType === 'audio') {
          user.audioTrack.play();
        }
      });

      client.on('user-unpublished', user => {
        const el = document.getElementById(`remote-player-${user.uid}`);
        if (el) el.remove();
      });

      // join channel (uid null allows Agora to assign a UID)
      const uid = await client.join(appId, channel, token, null);

      // create local tracks
      localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      localVideoTrack = await AgoraRTC.createCameraVideoTrack({ encoderConfig: '1080p' });

      // play local video
      localVideoTrack.play(localPlayer);

      // publish local tracks
      await client.publish([localAudioTrack, localVideoTrack]);

      joined = true;
      joinBtn.disabled = true;
      leaveBtn.disabled = false;
      muteAudioBtn.disabled = false;
      muteVideoBtn.disabled = false;

    } catch (err) {
      console.error('Join failed', err);
      alert('Unable to join the call. Check the Agora token server and console for details.');
    }
  }

  async function leaveCall() {
    if (!joined) return;
    try {
      if (localAudioTrack) { localAudioTrack.close(); localAudioTrack = null; }
      if (localVideoTrack) { localVideoTrack.close(); localVideoTrack = null; }
      if (client) { await client.unpublish(); await client.leave(); client = null; }

      // remove remote players
      remoteList.innerHTML = '';

      joined = false;
      joinBtn.disabled = false;
      leaveBtn.disabled = true;
      muteAudioBtn.disabled = true;
      muteVideoBtn.disabled = true;

    } catch (err) {
      console.error('Leave failed', err);
    }
  }

  function toggleAudio() {
    if (!localAudioTrack) return;
    const muted = localAudioTrack.isMuted();
    if (muted) localAudioTrack.setEnabled(true);
    else localAudioTrack.setEnabled(false);
    muteAudioBtn.innerText = muted ? 'Mute Audio' : 'Unmute Audio';
  }

  function toggleVideo() {
    if (!localVideoTrack) return;
    const muted = localVideoTrack.isMuted();
    if (muted) localVideoTrack.setEnabled(true);
    else localVideoTrack.setEnabled(false);
    muteVideoBtn.innerText = muted ? 'Mute Video' : 'Unmute Video';
  }

  // wire UI
  joinBtn.addEventListener('click', joinCall);
  leaveBtn.addEventListener('click', leaveCall);
  muteAudioBtn.addEventListener('click', toggleAudio);
  muteVideoBtn.addEventListener('click', toggleVideo);

})();
