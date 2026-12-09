// Random audio call: matchmaking + WebRTC signaling over WebSocket
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
  const file = path.join(__dirname, 'public', 'index.html');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
});

const wss = new WebSocketServer({ server });
let waiting = null; // one waiting client at a time

const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg));
const broadcastOnline = () => {
  const n = wss.clients.size;
  wss.clients.forEach(c => send(c, { type: 'online', n }));
};

function unpair(ws, notify = true) {
  if (waiting === ws) waiting = null;
  const peer = ws.peer;
  ws.peer = null;
  if (peer) {
    peer.peer = null;
    if (notify) send(peer, { type: 'peer-left' });
  }
}

function findMatch(ws) {
  unpair(ws, true);
  if (waiting && waiting !== ws && waiting.readyState === 1) {
    const other = waiting;
    waiting = null;
    ws.peer = other;
    other.peer = ws;
    send(other, { type: 'matched', initiator: true });
    send(ws, { type: 'matched', initiator: false });
  } else {
    waiting = ws;
    send(ws, { type: 'waiting' });
  }
}

wss.on('connection', ws => {
  ws.peer = null;
  ws.alive = true;
  ws.on('pong', () => (ws.alive = true));
  broadcastOnline();

  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'find') findMatch(ws);
    else if (m.type === 'leave') unpair(ws, true);
    else if (['offer', 'answer', 'ice'].includes(m.type) && ws.peer) {
      send(ws.peer, { type: m.type, data: m.data });
    }
  });

  ws.on('close', () => { unpair(ws, true); broadcastOnline(); });
});

// drop dead connections
setInterval(() => {
  wss.clients.forEach(c => {
    if (!c.alive) return c.terminate();
    c.alive = false;
    c.ping();
  });
}, 30000);

server.listen(PORT, () => console.log('Running on http://localhost:' + PORT));
