const express = require("express");
const router = express.Router();

// GET /api/stats/active-users
// req.app.get("onlineUsers") is a Set of socket-connected user ids, kept in server.js
router.get("/active-users", (req, res) => {
  const onlineUsers = req.app.get("onlineUsers") || new Set();
  res.json({ activeUsers: onlineUsers.size });
});

module.exports = router;
