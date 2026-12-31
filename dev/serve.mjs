// 로컬에서 열어 보기: node dev/serve.mjs → http://localhost:8123
// 가짜 Supabase Realtime 서버도 같이 떠서(포트 8124) 인터넷 없이 2명 접속을 시험할 수 있어요.
//   http://localhost:8123/?rt=http://localhost:8124        (직접 연결 시도)
//   http://localhost:8123/?rt=http://localhost:8124&nop2p  (중계만)
//   http://localhost:8123/?sw                             (오프라인 저장 켜기. 평소에는 꺼져 있어요)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LAG = +process.env.LAG || 0; // 중계 지연(ms) 흉내
const PORT = +process.env.PORT || 8123; // 가짜 Realtime 서버는 그다음 번호 (check-play.mjs가 빈 번호를 골라 줘요)
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html'; // 윈도우에서는 path가 /를 \로 바꾸니 그 전에 봐요
  p = path.normalize(p);
  fs.readFile(path.join(ROOT, p), (e, b) => {
    if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPE[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b);
  });
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));

// ── 아주 작은 Phoenix/Realtime 흉내 (외부 패키지 없이) ──
const socks = new Set();
let count = 0;
const frame = (op, buf) => {
  const n = buf.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : Buffer.from([0x80 | op, 126, n >> 8, n & 255]);
  return Buffer.concat([h, buf]);
};
const srv = http.createServer((q, r) => { r.writeHead(200, { 'access-control-allow-origin': '*' }); r.end(String(count)); });
srv.on('upgrade', (q, s) => {
  const key = crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${key}\r\n\r\n`);
  const me = { s, topics: new Set() }; socks.add(me);
  let buf = Buffer.alloc(0);
  const text = (o) => s.write(frame(1, Buffer.from(JSON.stringify(o))));
  s.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      let n = buf[1] & 127, o = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; }
      if (buf.length < o + 4 + n) return;
      const op = buf[0] & 15, mask = buf.subarray(o, o + 4), body = Buffer.from(buf.subarray(o + 4, o + 4 + n));
      for (let i = 0; i < n; i++) body[i] ^= mask[i & 3];
      buf = buf.subarray(o + 4 + n);
      if (op === 8) { s.end(); return; }
      if (op === 1) {
        const [jr, ref, topic, ev] = JSON.parse(body);
        if (ev === 'phx_join') me.topics.add(topic);
        if (ev === 'phx_leave') me.topics.delete(topic);
        text([jr, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]);
      } else if (op === 2 && body[0] === 3) { // 사용자 방송
        const L = [...body.subarray(1, 6)], enc = body[6];
        let p = 7 + L[0] + L[1];
        const topic = body.subarray(p, (p += L[2])), ev = body.subarray(p, (p += L[3])), rest = body.subarray(p + L[4]);
        const out = Buffer.concat([Buffer.from([4, topic.length, ev.length, 0, enc]), topic, ev, rest]);
        count++;
        for (const c of socks) if (c !== me && c.topics.has(String(topic))) { count++; setTimeout(() => c.s.writable && c.s.write(frame(2, out)), LAG); }
      }
    }
  });
  const bye = () => { socks.delete(me); };
  s.on('close', bye); s.on('error', bye);
}).listen(PORT + 1);
