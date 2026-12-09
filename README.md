# Hello Stranger – random audio calls

## Run locally
    npm install
    npm start
Open http://localhost:3000 in two browser tabs (or two devices on the same Wi-Fi) and click "Start talking" in both.

## Deploy (free options)
Render, Railway or Fly.io: push this folder to GitHub, create a Node web service, start command `npm start`.
Mic access needs HTTPS (localhost is exempt) – these hosts give you HTTPS automatically.

## Notes
- Audio is peer-to-peer (WebRTC). The server only matches people and relays signaling.
- Some mobile networks/firewalls need a TURN server; add one in the ICE list in public/index.html.
- Before going public, add reporting/blocking and age rules.
