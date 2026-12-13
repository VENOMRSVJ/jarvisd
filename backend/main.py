from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
import subprocess, time, psutil, feedparser

app = FastAPI(title="JARVIS Local Companion", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"], allow_methods=["*"], allow_headers=["*"])

APP_ALLOWLIST = {
    "chrome": ["cmd", "/c", "start", "", "chrome"],
    "explorer": ["explorer.exe"],
    "settings": ["cmd", "/c", "start", "", "ms-settings:"],
    "taskmgr": ["taskmgr.exe"],
    "notepad": ["notepad.exe"],
    "calculator": ["calc.exe"],
}
SITE_ALLOWLIST = {
    "youtube": "https://www.youtube.com",
    "google": "https://www.google.com",
    "gmail": "https://mail.google.com",
    "github": "https://github.com",
    "chatgpt": "https://chatgpt.com",
}
STARTED = time.time()

class LaunchRequest(BaseModel):
    app: str | None = None
    site: str | None = None

@app.get("/api/health")
def health():
    return {"ok": True, "service": "JARVIS"}

@app.get("/api/system")
def system():
    mem = psutil.virtual_memory()
    net = psutil.net_io_counters()
    gpu = gpu_temp = None
    try:
        r = subprocess.run(["nvidia-smi", "--query-gpu=utilization.gpu,temperature.gpu", "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=2)
        if r.returncode == 0 and r.stdout.strip():
            vals = [v.strip() for v in r.stdout.strip().split(",")]
            gpu, gpu_temp = int(vals[0]), int(vals[1])
    except Exception:
        pass
    uptime = int(time.time() - psutil.boot_time())
    return {
        "cpu": psutil.cpu_percent(interval=0.15),
        "ram": mem.percent,
        "ram_used_gb": round(mem.used / (1024**3), 1),
        "ram_total_gb": round(mem.total / (1024**3), 1),
        "gpu": gpu, "gpu_temp": gpu_temp,
        "network": f"TX {round(net.bytes_sent/1024**2)} MB / RX {round(net.bytes_recv/1024**2)} MB",
        "uptime": f"{uptime//3600}h {uptime%3600//60}m"
    }

@app.post("/api/launch")
def launch(req: LaunchRequest):
    if req.app:
        key = req.app.lower().strip()
        if key not in APP_ALLOWLIST:
            raise HTTPException(400, "Application is not on the allow-list")
        subprocess.Popen(APP_ALLOWLIST[key], shell=False)
        return {"ok": True, "launched": key}
    if req.site:
        key = req.site.lower().strip()
        url = SITE_ALLOWLIST.get(key)
        if not url and "." in key and " " not in key:
            url = key if key.startswith(("https://", "http://")) else "https://" + key
        if not url:
            raise HTTPException(400, "Website is not recognized")
        import webbrowser
        webbrowser.open(url)
        return {"ok": True, "opened": url}
    raise HTTPException(400, "Provide an app or site")

@app.get("/api/news")
def news():
    feeds = [
        ("BBC World", "https://feeds.bbci.co.uk/news/world/rss.xml"),
        ("BBC India", "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml"),
        ("NPR", "https://feeds.npr.org/1001/rss.xml"),
    ]
    items = []
    for source, url in feeds:
        try:
            parsed = feedparser.parse(url)
            for entry in parsed.entries[:4]:
                if getattr(entry, "title", None):
                    items.append({"source": source, "title": entry.title, "link": getattr(entry, "link", "#")})
        except Exception:
            continue
    return {"items": items[:12]}
