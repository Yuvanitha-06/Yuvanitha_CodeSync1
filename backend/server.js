require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const codeRoutes = require("./routes/codeRoutes");
const roomRoutes = require("./routes/roomRoutes");
const statsRoutes = require("./routes/statsRoutes");
const Room = require("./models/Room");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());

connectDB();

app.use("/api/auth", authRoutes);
app.use("/api/code", codeRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/stats", statsRoutes);

app.get("/", (req, res) => res.send("CodeSync API is running"));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "*" },
});

// Track distinct connected sockets as a proxy for "users currently using CodeSync"
const onlineUsers = new Set();
app.set("onlineUsers", onlineUsers);

io.on("connection", (socket) => {
  onlineUsers.add(socket.id);
  io.emit("active-users", onlineUsers.size);

  // ----- Real-time collaborative room events -----
  socket.on("room:join", ({ roomCode, name }) => {
    socket.join(roomCode);
    socket.data.roomCode = roomCode;
    socket.data.name = name;
    socket.to(roomCode).emit("room:user-joined", { name });
  });

  socket.on("room:code-change", async ({ roomCode, code }) => {
    socket.to(roomCode).emit("room:code-change", { code });
    // Persist latest code so late joiners / reloads see current state
    Room.findOneAndUpdate({ roomCode }, { code }).catch(() => {});
  });

  socket.on("room:language-change", ({ roomCode, language }) => {
    socket.to(roomCode).emit("room:language-change", { language });
    Room.findOneAndUpdate({ roomCode }, { language }).catch(() => {});
  });

  socket.on("room:output", ({ roomCode, output }) => {
    socket.to(roomCode).emit("room:output", { output });
  });

  socket.on("disconnect", () => {
    onlineUsers.delete(socket.id);
    io.emit("active-users", onlineUsers.size);
    if (socket.data.roomCode) {
      socket.to(socket.data.roomCode).emit("room:user-left", { name: socket.data.name });
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`CodeSync server running on port ${PORT}`));
