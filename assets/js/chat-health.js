(function () {
  const API = "http://127.0.0.1:3000/chat";
  const inp = document.getElementById("chatInput");
  const send = document.getElementById("sendBtn");
  const box = document.getElementById("messages");
  const typing = document.getElementById("typingIndicator");

  function add(text, who) {
    const div = document.createElement("div");
    div.className = "message " + (who === "user" ? "user" : "ai");
    div.innerText = text;
    box.appendChild(div);
    div.scrollIntoView({ behavior: "smooth" });
  }

  async function sendMsg() {
    const text = inp.value.trim();
    if (!text) return;
    add(text, "user");
    inp.value = "";

    typing.classList.remove("hidden");

    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });

    const data = await res.json();
    typing.classList.add("hidden");
    add(data.reply, "ai");
  }

  send.onclick = sendMsg;
  inp.onkeydown = e => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMsg();
    }
  };

  add("Haan bhai! bata kya haal-chaal? 😎", "ai");
})();
