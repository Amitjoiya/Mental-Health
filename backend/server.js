require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.GEMINI_API_KEY;
const BASE = "https://generativelanguage.googleapis.com/v1";

if (!API_KEY) {
  console.warn("Warning: GEMINI_API_KEY not set in environment. Create a .env with GEMINI_API_KEY=...");
}

async function listModels() {
  const url = `${BASE}/models?key=${API_KEY}`;
  const r = await fetch(url);
  const txt = await r.text();
  try {
    return { ok: r.ok, status: r.status, data: JSON.parse(txt) };
  } catch (e) {
    return { ok: r.ok, status: r.status, data: txt };
  }
}

function buildPrompt(userMessage) {
  return `Tu ek friendly dost hai jo WhatsApp-style Hindi me short aur casual reply karta hai.\nNo diagnosis. No medicines.\nBas chill, empathetic, aur practical tips de.\nUser: "${userMessage}"\nReply:`;
}

function extractTextFromResponse(body) {
  // try several known response shapes
  if (!body) return null;
  // shape: { candidates: [{ content: { parts: [{ text: '...' }] } }] }
  const a = body?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (a) return a;

  // shape: { candidates: [{ output: [{ content: '...' }] }] }
  const b = body?.candidates?.[0]?.output?.[0]?.content;
  if (b) return b;

  // shape: { output: [{ content: [{ text: '...' }] }] }
  const c = body?.output?.[0]?.content?.[0]?.text;
  if (c) return c;

  // shape: { text: '...' }
  if (typeof body?.text === "string") return body.text;

  // shape: { outputs: [{ text: '...' }, ...] }
  const d = body?.outputs?.[0]?.text;
  if (d) return d;

  // fallback to joined candidate strings
  if (Array.isArray(body?.candidates)) {
    return body.candidates.map((c) => JSON.stringify(c)).join("\n");
  }

  return null;
}

app.get("/models", async (req, res) => {
  try {
    const out = await listModels();
    return res.status(out.status || 200).json(out.data || { error: 'no-data' });
  } catch (err) {
    console.error("/models error:", err);
    return res.status(500).json({ error: String(err) });
  }
});

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) return res.json({ reply: "Bhai message to bhej 🤌" });

    if (!API_KEY) {
      console.error("Missing GEMINI_API_KEY");
      return res.status(500).json({ reply: "Server config missing. Check GEMINI_API_KEY" });
    }

    console.log("Incoming:", message);

    // 1) list models so we can pick a model the project/account actually has access to
    const lm = await listModels();
    if (!lm.ok) {
      console.error("ListModels failed", lm.status, lm.data);
      return res.status(502).json({ reply: "AI listing failed. Paste /models output to debug." });
    }

    const models = Array.isArray(lm.data?.models) ? lm.data.models.map(m => m.name) : [];
    if (models.length === 0) {
      console.error("No models in ListModels response:", lm.data);
      return res.status(502).json({ reply: "No AI models available for your key. Paste /models output to debug." });
    }

    // prefer gemini-like then bison
    const preferOrder = ["gemini", "bison", "chat-bison", "text-bison"];
    models.sort((a,b) => {
      const ai = preferOrder.findIndex(p=>a.includes(p));
      const bi = preferOrder.findIndex(p=>b.includes(p));
      return (ai === -1 ? 9 : ai) - (bi === -1 ? 9 : bi);
    });

    // Try each model until one works with generateContent
    for (const model of models) {
      try {
        const url = `${BASE}/${model}:generateContent?key=${API_KEY}`;
        const payload = {
          contents: [
            { parts: [{ text: buildPrompt(message) }] }
          ]
        };

        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        const txt = await r.text();
        let body;
        try { body = JSON.parse(txt); } catch(e) { body = txt; }

        if (!r.ok) {
          console.log(`Attempt with ${model} returned ${r.status}:`, body);
          // if 404 for this method, try next model
          continue;
        }

        const replyText = extractTextFromResponse(body);
        if (!replyText) {
          console.log("No text extracted for model", model, body);
          continue;
        }

        // success
        return res.json({ reply: String(replyText) });

      } catch (err) {
        console.log("Model attempt failed for", model, err && err.message ? err.message : err);
        continue; // try next model
      }
    }

    console.error("All model attempts failed. Provide /models output for debugging.");
    return res.status(502).json({ reply: "AI models didn't accept the request. Please run GET /models and paste output." });

  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ reply: "Server me issue aa gaya bhai 🫠 thoda ruko." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🔥 AI Backend running on http://127.0.0.1:${PORT}`);
});
