function updateStreakDisplay(streak) {
  document.getElementById("streak-count").textContent = streak;
  const user = CodeSyncAPI.getUser();
  if (user) {
    user.currentStreak = streak;
    CodeSyncAPI.setUser(user);
  }
}

async function loadHistory() {
  try {
    const data = await CodeSyncAPI.request("/code/history", { auth: true });
    const list = document.getElementById("history-list");
    list.innerHTML = "";
    data.snippets.forEach((s) => {
      const li = document.createElement("li");
      li.className = s.success ? "ok" : "fail";
      li.innerHTML = `<span>${s.language}</span><span>${new Date(s.createdAt).toLocaleString()}</span>`;
      list.appendChild(li);
    });
  } catch {
    // non-fatal - history is a nice-to-have
  }
}

async function refreshActiveUsers() {
  try {
    const data = await CodeSyncAPI.request("/stats/active-users");
    document.getElementById("active-users-count").textContent = data.activeUsers;
  } catch {
    // socket "active-users" event will keep this updated too
  }
}

function enterDashboard() {
  document.getElementById("dashboard").classList.remove("hidden");

  const user = CodeSyncAPI.getUser();
  if (user) {
    document.getElementById("user-name-pill").textContent = user.name;
    document.getElementById("streak-count").textContent = user.currentStreak || 0;
  }

  if (!editor) initEditor();
  if (!socket) initSocket();

  refreshActiveUsers();
  loadHistory();
}
