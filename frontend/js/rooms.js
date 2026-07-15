let socket = null;
let activeRoomCode = null;

function initSocket() {
  socket = io(SOCKET_URL);

  socket.on("active-users", (count) => {
    document.getElementById("active-users-count").textContent = count;
  });

  socket.on("room:user-joined", ({ name }) => {
    setRoomMsg(`${name} joined the room`, true);
    refreshParticipantsLabel();
  });

  socket.on("room:user-left", ({ name }) => {
    setRoomMsg(`${name} left the room`, false);
  });

  socket.on("room:code-change", ({ code }) => {
    suppressRemoteEcho = true;
    const cursor = editor.getCursor();
    editor.setValue(code);
    editor.setCursor(cursor);
    suppressRemoteEcho = false;
  });

  socket.on("room:language-change", ({ language }) => {
    setLanguage(language);
  });

  socket.on("room:output", ({ output }) => {
    const outputBox = document.getElementById("output-box");
    outputBox.classList.remove("hidden");
    document.getElementById("preview-frame").classList.add("hidden");
    outputBox.textContent = output;
  });
}

function setRoomMsg(text, success) {
  const el = document.getElementById("room-msg");
  el.textContent = text;
  el.classList.toggle("success", !!success);
}

function refreshParticipantsLabel() {
  // Lightweight indicator; full participant list comes back from /rooms/join
  const el = document.getElementById("room-participants");
  if (activeRoomCode) el.textContent = `Room ${activeRoomCode} is active`;
}

// ---------- Create room ----------
document.getElementById("create-room-btn").addEventListener("click", async () => {
  try {
    const data = await CodeSyncAPI.request("/rooms/create", {
      method: "POST",
      auth: true,
      body: { language: currentLang },
    });

    activeRoomCode = data.roomCode;
    document.getElementById("room-code-display").value = data.roomCode;
    document.getElementById("room-code-row").classList.remove("hidden");
    setRoomMsg("Room created. Share the code to invite others.", true);

    socket.emit("room:join", { roomCode: activeRoomCode, name: CodeSyncAPI.getUser()?.name || "Someone" });
    refreshParticipantsLabel();
  } catch (err) {
    setRoomMsg(err.message, false);
  }
});

// ---------- Copy room code ----------
document.getElementById("copy-room-code").addEventListener("click", async () => {
  const input = document.getElementById("room-code-display");
  try {
    await navigator.clipboard.writeText(input.value);
    setRoomMsg("Room code copied to clipboard!", true);
  } catch {
    input.select();
    document.execCommand("copy");
    setRoomMsg("Room code copied!", true);
  }
});

// ---------- Join room ----------
document.getElementById("join-room-btn").addEventListener("click", async () => {
  const roomCodeInput = document.getElementById("join-room-input");
  const roomCode = roomCodeInput.value.trim().toUpperCase();
  if (!roomCode) return;

  try {
    const data = await CodeSyncAPI.request("/rooms/join", {
      method: "POST",
      auth: true,
      body: { roomCode },
    });

    activeRoomCode = data.roomCode;
    document.getElementById("room-code-display").value = data.roomCode;
    document.getElementById("room-code-row").classList.remove("hidden");

    setLanguage(data.language);
    suppressRemoteEcho = true;
    editor.setValue(data.code || BOILERPLATE[data.language]);
    suppressRemoteEcho = false;

    setRoomMsg(`Joined room ${roomCode}`, true);
    document.getElementById("room-participants").textContent = `Participants: ${data.participants.join(", ")}`;

    socket.emit("room:join", { roomCode: activeRoomCode, name: CodeSyncAPI.getUser()?.name || "Someone" });
  } catch (err) {
    setRoomMsg(err.message, false);
  }
});

// ---------- Broadcast helpers (called from editor.js) ----------
function broadcastCodeChange(code) {
  if (socket && activeRoomCode) socket.emit("room:code-change", { roomCode: activeRoomCode, code });
}

function broadcastLanguageChange(language) {
  if (socket && activeRoomCode) socket.emit("room:language-change", { roomCode: activeRoomCode, language });
}

function broadcastOutput(output) {
  if (socket && activeRoomCode) socket.emit("room:output", { roomCode: activeRoomCode, output });
}
