// safe requires with helpful errors so missing modules don't crash silently
let express, cors, dotenv;
try {
  dotenv = require('dotenv');
  dotenv.config();
} catch (e) {
  console.error('Missing dependency: dotenv. Run `npm install` inside backend/agora-server');
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
}

try {
  express = require('express');
  cors = require('cors');
} catch (e) {
  console.error('Missing dependencies: express or cors. Run `npm install` inside backend/agora-server');
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
}

const app = express();
app.use(cors());

// Try to load token builder from known packages. Prefer 'agora-token' which exports RtcTokenBuilder
let RtcTokenBuilder = null;
let RtcRole = null;
try {
  const pkg = require('agora-token');
  // 'agora-token' exports RtcTokenBuilder and RtcRole
  RtcTokenBuilder = pkg.RtcTokenBuilder || pkg;
  RtcRole = pkg.RtcRole || { PUBLISHER: 1, SUBSCRIBER: 2 };
} catch (e1) {
  try {
    // fallback to older 'agora-access-token' shapes
    const pkg2 = require('agora-access-token');
    // some versions expose AccessToken utilities; assign the pkg for later inspection
    RtcTokenBuilder = pkg2;
    // no standard RtcRole here, use defaults
    RtcRole = pkg2.RtcRole || { PUBLISHER: 1, SUBSCRIBER: 2 };
  } catch (e2) {
    console.error("agora token package not found. Please run npm install in backend/agora-server and ensure either 'agora-token' or 'agora-access-token' is installed.");
  }
}

const APP_ID = process.env.AGORA_APP_ID;
const APP_CERT = process.env.AGORA_APP_CERTIFICATE;

app.get("/rtc-token", (req, res) => {
  const channelName = req.query.channel;
  if (!channelName) return res.status(400).json({ error: "channel is required" });

  if (!APP_ID || !APP_CERT) {
    return res.status(500).json({ error: "AGORA_APP_ID or AGORA_APP_CERTIFICATE not set on server" });
  }

  if (!RtcTokenBuilder) {
    return res.status(500).json({ error: "Agora token builder not available on server. Install agora-access-token" });
  }

  const uid = 0; // allow Agora to assign
  const role = (RtcRole && RtcRole.PUBLISHER) ? RtcRole.PUBLISHER : 1;
  const expireSeconds = 3600; // 1 hour
  const currentTs = Math.floor(Date.now() / 1000);
  const privilegeTs = currentTs + expireSeconds;

  try {
    // prefer buildTokenWithUid if available
    let token;
    if (typeof RtcTokenBuilder.buildTokenWithUid === 'function') {
      token = RtcTokenBuilder.buildTokenWithUid(APP_ID, APP_CERT, channelName, uid, role, privilegeTs);
    } else if (typeof RtcTokenBuilder.buildTokenWithAccount === 'function') {
      token = RtcTokenBuilder.buildTokenWithAccount(APP_ID, APP_CERT, channelName, uid, role, privilegeTs);
    } else if (typeof RtcTokenBuilder === 'function') {
      token = RtcTokenBuilder(APP_ID, APP_CERT, channelName, uid, role, privilegeTs);
    } else {
      throw new Error('Unsupported token builder shape');
    }

    return res.json({ token, appId: APP_ID, channel: channelName });
  } catch (err) {
    console.error('Token error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'token generation failed', details: String(err) });
  }
});

// simple health check
app.get('/health', (req, res) => {
  res.json({ ok: true, env: !!(APP_ID && APP_CERT) });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Agora backend running at http://127.0.0.1:${PORT}`);
});
