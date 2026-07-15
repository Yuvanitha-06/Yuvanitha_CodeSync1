// ---------- Language configuration ----------
const LANG_MODES = {
  javascript: { mode: "javascript", name: "JavaScript" },
  node: { mode: "javascript", name: "Node.js" },
  python: { mode: "python", name: "Python" },
  java: { mode: "text/x-java", name: "Java" },
  c: { mode: "text/x-csrc", name: "C" },
  cpp: { mode: "text/x-c++src", name: "C++" },
  sql: { mode: "text/x-sql", name: "SQL" },
  html: { mode: "htmlmixed", name: "HTML" },
  css: { mode: "css", name: "CSS" },
  react: { mode: "jsx", name: "React (JSX)" },
};

const BOILERPLATE = {
  javascript: `console.log("Hello from CodeSync!");`,
  node: `console.log("Hello from Node.js on CodeSync!");`,
  python: `print("Hello from CodeSync!")`,
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from CodeSync!");\n    }\n}`,
  c: `#include <stdio.h>\n\nint main() {\n    printf("Hello from CodeSync!\\n");\n    return 0;\n}`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from CodeSync!" << endl;\n    return 0;\n}`,
  sql: `CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO users (name) VALUES ('Ada');\nSELECT * FROM users;`,
  html: `<!DOCTYPE html>\n<html>\n  <body>\n    <h1>Hello from CodeSync!</h1>\n  </body>\n</html>`,
  css: `body {\n  background: #0b1e3d;\n  color: #eaf0fb;\n  font-family: sans-serif;\n}`,
  react: `function App() {\n  return <h1>Hello from CodeSync!</h1>;\n}`,
};

let currentLang = "javascript";
let editor;
let suppressRemoteEcho = false; // avoids echoing back a change we just received

function initEditor() {
  editor = CodeMirror.fromTextArea(document.getElementById("code-editor"), {
    lineNumbers: true,
    mode: LANG_MODES[currentLang].mode,
    theme: "dracula",
    autoCloseBrackets: true,
    matchBrackets: true,
    tabSize: 2,
    extraKeys: { "Ctrl-Space": "autocomplete" },
    hintOptions: { hint: CodeMirror.hint.anyword },
  });

  editor.setValue(BOILERPLATE[currentLang]);

  // Live "syntax correction" hints while typing (word/keyword suggestions per mode)
  editor.on("keyup", (cm, event) => {
    const noHintKeys = ["Enter", "Escape", " ", "Backspace", "Tab"];
    if (!cm.state.completionActive && !noHintKeys.includes(event.key) && /[\w.]/.test(event.key)) {
      CodeMirror.commands.autocomplete(cm, null, { completeSingle: false });
    }
  });

  // Broadcast edits to the room (if one is active) for real-time collaboration
  editor.on("change", (cm, changeObj) => {
    if (suppressRemoteEcho) return;
    if (changeObj.origin === "setValue") return;
    broadcastCodeChange(cm.getValue());
  });
}

function setLanguage(lang) {
  currentLang = lang;
  editor.setOption("mode", LANG_MODES[lang].mode);
  document.getElementById("current-lang-label").textContent = LANG_MODES[lang].name;

  suppressRemoteEcho = true;
  editor.setValue(BOILERPLATE[lang]);
  suppressRemoteEcho = false;

  document.querySelectorAll("#language-list li").forEach((li) => {
    li.classList.toggle("active", li.dataset.lang === lang);
  });

  document.getElementById("preview-frame").classList.add("hidden");
  document.getElementById("output-box").classList.remove("hidden");
  document.getElementById("output-box").textContent = "Run your code to see the output here.";

  broadcastLanguageChange(lang);
}

document.querySelectorAll("#language-list li").forEach((li) => {
  li.addEventListener("click", () => setLanguage(li.dataset.lang));
});

// ---------- Run / compile ----------
async function runCurrentCode() {
  const code = editor.getValue();
  const outputBox = document.getElementById("output-box");
  const previewFrame = document.getElementById("preview-frame");
  const runBtn = document.getElementById("run-btn");

  runBtn.disabled = true;
  runBtn.textContent = "Running…";

  try {
    if (["html", "css", "react"].includes(currentLang)) {
      renderClientSidePreview(currentLang, code);
      outputBox.classList.add("hidden");
      previewFrame.classList.remove("hidden");
      broadcastOutput("Rendered in live preview");
    } else {
      const data = await CodeSyncAPI.request("/code/run", {
        method: "POST",
        auth: true,
        body: { language: currentLang, code },
      });

      outputBox.classList.remove("hidden");
      previewFrame.classList.add("hidden");
      outputBox.textContent = data.output;
      outputBox.style.color = data.success ? "var(--success)" : "var(--danger)";

      updateStreakDisplay(data.streak);
      prependHistory(currentLang, data.success);
      broadcastOutput(data.output);
    }
  } catch (err) {
    outputBox.classList.remove("hidden");
    previewFrame.classList.add("hidden");
    outputBox.textContent = "Error: " + err.message;
    outputBox.style.color = "var(--danger)";
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "▶ Run";
  }
}

document.getElementById("run-btn").addEventListener("click", runCurrentCode);

function renderClientSidePreview(lang, code) {
  const frame = document.getElementById("preview-frame");
  let doc;

  if (lang === "html") {
    doc = code;
  } else if (lang === "css") {
    doc = `<html><head><style>${code}</style></head><body><h1>Preview</h1><p>Edit the CSS to style this text.</p></body></html>`;
  } else if (lang === "react") {
    doc = `
      <html>
        <head>
          <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
          <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
          <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
        </head>
        <body>
          <div id="root"></div>
          <script type="text/babel">
            ${code}
            const root = ReactDOM.createRoot(document.getElementById('root'));
            root.render(<App />);
          </script>
        </body>
      </html>`;
  }

  frame.srcdoc = doc;
}

function prependHistory(lang, success) {
  const list = document.getElementById("history-list");
  const li = document.createElement("li");
  li.className = success ? "ok" : "fail";
  li.innerHTML = `<span>${LANG_MODES[lang].name}</span><span>${new Date().toLocaleTimeString()}</span>`;
  list.prepend(li);
  while (list.children.length > 15) list.removeChild(list.lastChild);
}
