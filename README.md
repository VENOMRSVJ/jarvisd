# JARVIS HUD

A futuristic Windows desktop assistant inspired by your supplied cyan sci-fi HUD reference.

## Included in this first version
- Responsive neon-cyan HUD dashboard with animated central reactor
- Live clock/date and dashboard telemetry
- Browser voice input using Web Speech API where supported
- App and website launch controls through an optional local Windows API
- RSS headline panel
- Safe allow-listed local actions

## Start the dashboard
Requires Node.js 20+.
```bash
npm install
npm run dev
```
Open the localhost URL printed by Vite.

## Optional Windows companion API
Requires Python 3.11+.
```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
uvicorn backend.main:app --host 127.0.0.1 --port 8765
```
The UI can run in preview mode without the API. Local app launching and live system readings require the companion API.

## Voice and wake word
The current browser voice button starts speech recognition after a click. It does **not** yet provide a reliable always-on single-word "Jarvis" wake word. That requires a dedicated wake-word engine and microphone background service, planned as a separate integration.

## Safety
The local API binds only to 127.0.0.1 and only launches allow-listed apps/sites. It does not execute arbitrary shell commands, delete files, send messages, make payments, or power off the PC.
