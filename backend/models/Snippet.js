const mongoose = require("mongoose");

const snippetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    language: { type: String, required: true },
    code: { type: String, required: true },
    stdin: { type: String, default: "" },
    output: { type: String, default: "" },
    status: { type: String, default: "" }, // e.g. "Accepted", "Compilation Error", "Runtime Error"
    success: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Snippet", snippetSchema);
