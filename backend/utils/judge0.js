const axios = require("axios");

// Judge0 CE language IDs. Verify current IDs at:
// https://ce.judge0.com/#statuses-and-languages-language-get
const LANGUAGE_MAP = {
  c: 50, // C (GCC 9.2.0)
  cpp: 54, // C++ (GCC 9.2.0)
  java: 62, // Java (OpenJDK 13.0.1)
  python: 71, // Python 3.8.1
  javascript: 63, // JavaScript (Node.js 12.14.0)
  node: 63,
  sql: 82, // SQL (SQLite 3.27.2)
};

// Languages rendered/run entirely client-side (no compiler needed).
const CLIENT_SIDE_LANGUAGES = ["html", "css", "react"];

function isClientSideLanguage(language) {
  return CLIENT_SIDE_LANGUAGES.includes(language);
}

async function runCode({ language, code, stdin = "" }) {
  const langId = LANGUAGE_MAP[language];
  if (!langId) {
    throw new Error(`Unsupported language for execution: ${language}`);
  }

  const base = process.env.JUDGE0_API_URL;
  const headers = {
    "content-type": "application/json",
    "X-RapidAPI-Key": process.env.JUDGE0_API_KEY,
    "X-RapidAPI-Host": process.env.JUDGE0_API_HOST,
  };

  // wait=true keeps this simple (synchronous). For heavy production traffic,
  // switch to submitting + polling the token instead.
  const { data } = await axios.post(
    `${base}/submissions?base64_encoded=false&wait=true`,
    {
      language_id: langId,
      source_code: code,
      stdin,
    },
    { headers }
  );

  const output = (data.stdout || "") + (data.stderr || "") + (data.compile_output || "");
  const status = data.status ? data.status.description : "Unknown";
  const success = status === "Accepted";

  return { output: output.trim() || "(no output)", status, success };
}

module.exports = { runCode, isClientSideLanguage, LANGUAGE_MAP };
