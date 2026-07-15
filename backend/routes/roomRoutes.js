const express = require("express");
const requireAuth = require("../middleware/auth");
const Room = require("../models/Room");

const router = express.Router();

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no confusing chars like 0/O, 1/I
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// POST /api/rooms/create  { language }
router.post("/create", requireAuth, async (req, res) => {
  try {
    let roomCode;
    let exists = true;
    while (exists) {
      roomCode = generateRoomCode();
      exists = await Room.findOne({ roomCode });
    }

    const room = await Room.create({
      roomCode,
      language: req.body.language || "javascript",
      host: req.user._id,
      participants: [{ user: req.user._id, name: req.user.name }],
    });

    res.status(201).json({ roomCode: room.roomCode, language: room.language });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not create room", error: err.message });
  }
});

// POST /api/rooms/join  { roomCode }
router.post("/join", requireAuth, async (req, res) => {
  try {
    const roomCode = (req.body.roomCode || "").toUpperCase().trim();
    const room = await Room.findOne({ roomCode });
    if (!room) return res.status(404).json({ message: "Room not found. Check the code and try again." });

    const alreadyIn = room.participants.some((p) => String(p.user) === String(req.user._id));
    if (!alreadyIn) {
      room.participants.push({ user: req.user._id, name: req.user.name });
      await room.save();
    }

    res.json({
      roomCode: room.roomCode,
      language: room.language,
      code: room.code,
      participants: room.participants.map((p) => p.name),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not join room", error: err.message });
  }
});

module.exports = router;
