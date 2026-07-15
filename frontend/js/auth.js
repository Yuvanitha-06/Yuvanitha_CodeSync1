// ---------- Terminal typing demo (signature hero element) ----------
(function typingDemo() {
  const el = document.getElementById("typing-demo");
  const lines = [
    "> room.join('CodeSync')",
    "> language: javascript",
    "console.log('hello, team');",
    "// streak: 4 days 🔥",
  ];
  let li = 0, ci = 0;

  function tick() {
    if (li >= lines.length) { li = 0; el.textContent = ""; }
    const line = lines[li];
    el.textContent += line[ci];
    ci++;
    if (ci >= line.length) {
      el.textContent += "\n";
      ci = 0; li++;
      setTimeout(tick, 500);
    } else {
      setTimeout(tick, 35);
    }
  }
  tick();
})();

// ---------- Card switching ----------
document.querySelectorAll("[data-target]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    document.querySelectorAll(".auth-card").forEach((c) => c.classList.add("hidden"));
    document.getElementById(link.dataset.target).classList.remove("hidden");
  });
});

function showCard(id) {
  document.querySelectorAll(".auth-card").forEach((c) => c.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
}

// ---------- Signup ----------
document.getElementById("signup-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("signup-msg");
  msg.textContent = "";
  try {
    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;

    const data = await CodeSyncAPI.request("/auth/signup", { method: "POST", body: { name, email, password } });
    document.getElementById("verify-email-label").textContent = data.email;
    showCard("verify-form");
  } catch (err) {
    msg.textContent = err.message;
  }
});

// ---------- Verify email ----------
document.getElementById("verify-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("verify-msg");
  msg.textContent = "";
  try {
    const email = document.getElementById("verify-email-label").textContent;
    const code = document.getElementById("verify-code").value.trim();

    const data = await CodeSyncAPI.request("/auth/verify-email", { method: "POST", body: { email, code } });
    CodeSyncAPI.setToken(data.token);
    CodeSyncAPI.setUser(data.user);
    showWelcomePopup("Welcome to CodeSync!", `Great to have you, ${data.user.name}. Your streak starts today.`);
  } catch (err) {
    msg.textContent = err.message;
  }
});

document.getElementById("resend-code").addEventListener("click", async (e) => {
  e.preventDefault();
  const email = document.getElementById("verify-email-label").textContent;
  const msg = document.getElementById("verify-msg");
  try {
    await CodeSyncAPI.request("/auth/resend-code", { method: "POST", body: { email } });
    msg.textContent = "A new code has been sent.";
    msg.classList.add("success");
  } catch (err) {
    msg.textContent = err.message;
  }
});

// ---------- Login ----------
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("login-msg");
  msg.textContent = "";
  try {
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const data = await CodeSyncAPI.request("/auth/login", { method: "POST", body: { email, password } });
    CodeSyncAPI.setToken(data.token);
    CodeSyncAPI.setUser(data.user);
    showWelcomePopup("Welcome back!", `Good to see you again, ${data.user.name}.`);
  } catch (err) {
    if (err.data && err.data.needsVerification) {
      document.getElementById("verify-email-label").textContent = err.data.email;
      showCard("verify-form");
      msg.textContent = "Please verify your email first — we've shown the verification form.";
    } else {
      msg.textContent = err.message;
    }
  }
});

// ---------- Welcome popup + transition into dashboard ----------
function showWelcomePopup(title, subtitle) {
  document.getElementById("popup-title").textContent = title;
  document.getElementById("popup-subtitle").textContent = subtitle;
  document.getElementById("welcome-popup").classList.remove("hidden");
}

document.getElementById("popup-close").addEventListener("click", () => {
  document.getElementById("welcome-popup").classList.add("hidden");
  enterDashboard();
});

document.getElementById("logout-btn").addEventListener("click", () => {
  CodeSyncAPI.clearToken();
  localStorage.removeItem("codesync_user");
  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("auth-screen").classList.remove("hidden");
  showCard("login-form");
});

// If a token already exists (page reload), skip straight to the dashboard.
window.addEventListener("DOMContentLoaded", () => {
  if (CodeSyncAPI.getToken() && CodeSyncAPI.getUser()) {
    document.getElementById("auth-screen").classList.add("hidden");
    enterDashboard();
  }
});
