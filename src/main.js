import "./style.css";
const $ = (id) => document.getElementById(id);
const API = "http://127.0.0.1:8765";
const pad = n => String(n).padStart(2, "0");

function updateClock() {
  const d = new Date();
  $("clock").textContent = d.toLocaleTimeString("en-IN", { hour12: false });
  $("date").textContent = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  $("day").textContent = pad(d.getDate());
  $("month").textContent = d.toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
  $("weekday").textContent = d.toLocaleDateString("en-IN", { weekday: "long" }).toUpperCase();
}
setInterval(updateClock, 1000); updateClock();

function setStatus(main, sub = "JARVIS READY") {
  $("status").textContent = main.toUpperCase();
  $("substatus").textContent = sub.toUpperCase();
}
async function api(path, options = {}) {
  const res = await fetch(API + path, { ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  if (!res.ok) throw new Error("Local API request failed");
  return res.json();
}
async function loadSystem() {
  try {
    const s = await api("/api/system");
    $("api-state").textContent = "CONNECTED";
    $("cpu").innerHTML = Math.round(s.cpu) + "<small>%</small>";
    $("ram").innerHTML = Math.round(s.ram) + "<small>%</small>";
    $("gpu").innerHTML = (s.gpu ?? "--") + "<small>%</small>";
    $("cpu-ring").style.setProperty("--value", s.cpu + "%");
    $("ram-ring").style.setProperty("--value", s.ram + "%");
    $("gpu-ring").style.setProperty("--value", (s.gpu ?? 0) + "%");
    $("cpu-note").textContent = "Processor utilization";
    $("ram-note").textContent = s.ram_used_gb + " / " + s.ram_total_gb + " GB used";
    $("gpu-note").textContent = s.gpu_temp == null ? "GPU temperature unavailable" : s.gpu_temp + "°C";
    $("network").textContent = s.network;
    $("uptime").textContent = s.uptime;
  } catch {
    $("api-state").textContent = "PREVIEW";
  }
}
async function loadNews() {
  const list = $("news-list");
  try {
    const data = await api("/api/news");
    list.innerHTML = "";
    data.items.slice(0, 5).forEach(item => {
      const a = document.createElement("a");
      a.className = "news-item"; a.href = item.link; a.target = "_blank"; a.rel = "noreferrer";
      const title = document.createElement("b"); title.textContent = item.title;
      const source = document.createElement("small"); source.textContent = item.source;
      a.append(title, source); list.append(a);
    });
    if (!data.items.length) list.textContent = "No headlines available.";
  } catch {
    list.innerHTML = '<p class="muted">Start the local companion API to load live headlines.</p>';
  }
}
async function launch(payload) {
  try { await api("/api/launch", { method: "POST", body: JSON.stringify(payload) }); setStatus("Command executed", payload.app || payload.site); }
  catch { setStatus("Local API offline", "Start the Windows companion service"); }
}
document.querySelectorAll("[data-app]").forEach(b => b.addEventListener("click", () => launch({ app: b.dataset.app })));
document.querySelectorAll("[data-site]").forEach(b => b.addEventListener("click", () => launch({ site: b.dataset.site })));
$("refresh-news").addEventListener("click", loadNews);
$("vol-down").addEventListener("click", () => setStatus("Use Windows volume keys", "Media controls integration planned"));
$("vol-up").addEventListener("click", () => setStatus("Use Windows volume keys", "Media controls integration planned"));

async function command(text) {
  const c = text.toLowerCase().trim();
  setStatus("Processing command", c);
  const sites = ["youtube", "google", "gmail", "github", "chatgpt"];
  const apps = ["chrome", "explorer", "settings", "taskmgr", "notepad", "calculator"];
  if (c.includes("news") || c.includes("headlines")) { await loadNews(); setStatus("News feed refreshed"); return; }
  if (c.startsWith("open ") || c.startsWith("launch ") || c.startsWith("go to ")) {
    const target = c.replace(/^(open|launch|go to)\s+/, "").trim();
    if (sites.includes(target)) return launch({ site: target });
    if (apps.includes(target)) return launch({ app: target });
    return launch({ site: target });
  }
  if (c.startsWith("search for ")) {
    const q = c.slice(11);
    window.open("https://www.google.com/search?q=" + encodeURIComponent(q), "_blank", "noopener");
    setStatus("Searching the web", q); return;
  }
  if (c.includes("cpu") || c.includes("gpu") || c.includes("ram") || c.includes("system status")) {
    await loadSystem(); setStatus("System telemetry updated"); return;
  }
  setStatus("Command not recognized", "Try open YouTube, search for…, read the news");
}
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = "en-IN"; recognition.interimResults = false; recognition.maxAlternatives = 1;
  recognition.onstart = () => setStatus("Listening", "Speak your command now");
  recognition.onresult = e => command(e.results[0][0].transcript);
  recognition.onerror = () => setStatus("Voice recognition error", "Check microphone permission and internet");
  recognition.onend = () => $("voice").classList.remove("listening");
  $("voice").addEventListener("click", () => { $("voice").classList.add("listening"); recognition.start(); });
} else {
  $("voice").addEventListener("click", () => setStatus("Voice unavailable", "Try Microsoft Edge or Chrome"));
}
loadSystem(); loadNews(); setInterval(loadSystem, 4000); setInterval(loadNews, 300000);
