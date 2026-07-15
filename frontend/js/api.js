const CodeSyncAPI = {
  getToken() {
    return localStorage.getItem("codesync_token");
  },
  setToken(token) {
    localStorage.setItem("codesync_token", token);
  },
  clearToken() {
    localStorage.removeItem("codesync_token");
  },
  getUser() {
    try {
      return JSON.parse(localStorage.getItem("codesync_user") || "null");
    } catch {
      return null;
    }
  },
  setUser(user) {
    localStorage.setItem("codesync_user", JSON.stringify(user));
  },

  async request(path, { method = "GET", body, auth = false } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth) {
      const token = this.getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || "Request failed");
      err.data = data;
      throw err;
    }
    return data;
  },
};
