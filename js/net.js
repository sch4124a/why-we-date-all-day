// 두 사람 연결. Supabase Realtime 채널에서 만나고, 되면 휴대폰끼리 직접(WebRTC) 이어요.
// 직접 연결이 안 되는 통신망에서는 Supabase 채널로 계속 주고받아요.
import * as CFG from './config.js';
import { BUILD } from './update.js';

const q = new URLSearchParams(location.search);
// 개발용: ?rt=http://localhost:포트 로 가짜 서버에 붙고, ?nop2p 로 직접 연결을 끌 수 있어요. localhost에서만 동작해요.
const dev = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const URL_ = (dev && q.get('rt')) || CFG.SUPABASE_URL;
const NO_P2P = dev && q.has('nop2p');

let clientP = null;
export function client() { // 여럿이 하는 게임(hit)의 접속도 같이 써요
  return (clientP ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = new URL('../vendor/supabase-2.121.0.js', import.meta.url).href;
    s.onload = () => ok(window.supabase.createClient(URL_, CFG.SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 30 } },
    }));
    s.onerror = () => { clientP = null; s.remove(); no(new Error('load')); };
    document.head.append(s);
  }));
}

const now = () => performance.now();
export const newCode = () => String(10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90000));

export class Room {
  // cb: {peer(peer|null), msg(m), status(text)}
  // game: 게임 id. 볼깨물기('')가 아니면 채널을 따로 써서 방 번호가 같아도 섞이지 않아요
  constructor(code, cb, game = '') {
    this.topic = `${CFG.CHANNEL_PREFIX}${game && game + ':'}${code}`;
    this.code = code; this.cb = cb;
    this.id = Math.random().toString(36).slice(2, 10);
    // 먼저 들어온 사람이 방장. 새로고침해도 순서를 지켜요.
    const key = `cheekbite:t0:${game && game + ':'}${code}`;
    let t0 = Date.now();
    try { t0 = +sessionStorage.getItem(key) || t0; sessionStorage.setItem(key, t0); } catch { /* 사생활 보호 모드 */ }
    this.t0 = t0;
    this.pref = null; this.peer = null; this.closed = false; this.status = 'connecting';
    this.last = 0; this.sent = 0; this.p2p = false; this.full = false;
    this.onVis = () => { if (!document.hidden && now() - this.tick > 2500) this.rejoin(); };
    this.onBye = () => this.send({ t: 'bye' });
    document.addEventListener('visibilitychange', this.onVis);
    addEventListener('pagehide', this.onBye);
    this.tick = now();
    this.timer = setInterval(() => this.beat(), 500);
    this.join();
  }
  get lead() { return !this.peer || this.t0 < this.peer.t0 || (this.t0 === this.peer.t0 && this.id < this.peer.id); }
  get hz() { return this.p2p ? 24 : 9; } // 무료 한도를 아끼려고 중계일 때는 덜 보내요

  set(st) { if (this.status !== st) { this.status = st; this.cb.status?.(st); } }

  async join() {
    const turn = (this.turn = (this.turn || 0) + 1);
    this.set('connecting');
    try {
      const c = await client();
      if (this.closed || turn !== this.turn) return;
      const ch = c.channel(this.topic, { config: { broadcast: { self: false, ack: false } } });
      this.ch = ch; this.joined = false;
      ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (this.ch === ch) this.recv(payload, false); });
      ch.subscribe((st) => {
        if (this.ch !== ch) return;
        if (st === 'SUBSCRIBED') { this.joined = true; this.set('online'); this.hello(); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') {
          this.joined = false; this.set('retry');
          clearTimeout(this.retry); this.retry = setTimeout(() => this.rejoin(), 2500);
        }
      });
    } catch {
      this.set('retry');
      clearTimeout(this.retry); this.retry = setTimeout(() => this.rejoin(), 3000);
    }
  }
  async rejoin() {
    if (this.closed) return;
    clearTimeout(this.retry);
    const old = this.ch; this.ch = null; this.joined = false;
    if (old) { try { (await client()).removeChannel(old); } catch { /* 이미 끊긴 채널 */ } }
    this.join();
  }

  // p: 규칙 번호. 번호가 다르면 서로 다른 게임이라 짝을 짓지 않고 새로고침을 안내해요
  hello() { this.relay({ t: 'hi', p: BUILD.rules, t0: this.t0, pref: this.pref, seen: this.peer?.id || null }); }

  beat() {
    this.tick = now();
    if (this.peer && now() - this.last > 5000) this.drop('timeout');
    if (this.odd && now() - this.odd > 5000) { this.odd = 0; this.set('online'); }
    if (!this.peer) { if (this.joined && now() - this.sent > 1400) this.hello(); }
    else if (now() - this.sent > 900) this.send({ t: 'ping' });
  }
  drop(why) {
    if (!this.peer) return;
    this.closeRtc(); this.peer = null; this.cb.peer?.(null, why);
  }

  relay(m) {
    if (!this.joined || !this.ch) return;
    this.sent = now();
    this.ch.send({ type: 'broadcast', event: 'm', payload: { ...m, f: this.id } });
  }
  send(m) {
    if (this.p2p && this.dc?.readyState === 'open') {
      this.sent = now();
      try { this.dc.send(JSON.stringify(m)); return; } catch { this.p2p = false; }
    }
    if (this.peer) this.relay({ ...m, to: this.peer.id });
  }

  recv(m, direct) {
    if (!m || (!direct && m.f === this.id) || (m.to && m.to !== this.id)) return;
    if (m.t === 'hi') {
      if (this.peer && this.peer.id !== m.f) {
        if (now() - this.last < 3000) { this.relay({ t: 'full', to: m.f }); return; }
        this.drop('replaced');
      }
      if (!this.peer) {
        if (m.seen && m.seen !== this.id) return; // 이미 다른 사람과 짝인 방
        const p = m.p || 1;
        if (p !== BUILD.rules) { this.odd = now(); this.set(p > BUILD.rules ? 'older' : 'newer'); return; }
        if (this.odd) { this.odd = 0; this.set('online'); }
        this.peer = { id: m.f, t0: m.t0, pref: m.pref };
        this.last = now(); this.full = false;
        this.hello();
        this.cb.peer?.(this.peer);
        if (this.lead) this.startRtc();
      } else if (m.seen !== this.id) { // 상대가 나를 잃어버렸다가 돌아온 경우
        this.hello();
        if (this.lead && !this.p2p) this.startRtc();
      }
      this.last = now();
      return;
    }
    if (m.t === 'full') { if (!this.peer) { this.full = true; this.set('full'); } return; }
    if (!this.peer || (!direct && m.f !== this.peer.id)) return;
    this.last = now();
    if (m.t === 'bye') { this.drop('bye'); return; }
    if (m.t === 'rtc') { this.onRtc(m); return; }
    if (m.t !== 'ping') this.cb.msg?.(m);
  }

  // ── 직접 연결 ──
  makePc(rs) {
    this.closeRtc();
    const pc = new RTCPeerConnection({ iceServers: CFG.ICE_SERVERS });
    this.pc = pc; this.rs = rs; this.ice = [];
    pc.onicecandidate = (e) => { if (e.candidate && this.pc === pc) this.relay({ t: 'rtc', rs, c: e.candidate.toJSON(), to: this.peer?.id }); };
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      if (pc.connectionState === 'failed') this.closeRtc();
      else if (pc.connectionState === 'disconnected') this.p2p = false;
      else if (pc.connectionState === 'connected' && this.dc?.readyState === 'open') this.p2p = true;
    };
    return pc;
  }
  wire(dc) {
    this.dc = dc;
    dc.onopen = () => { if (this.dc === dc) this.p2p = true; };
    dc.onclose = () => { if (this.dc === dc) this.p2p = false; };
    dc.onmessage = (e) => { if (this.dc !== dc) return; try { this.recv(JSON.parse(e.data), true); } catch { /* 깨진 메시지는 무시 */ } };
  }
  async startRtc() {
    if (NO_P2P || typeof RTCPeerConnection === 'undefined') return;
    try {
      const rs = Math.random().toString(36).slice(2, 8), pc = this.makePc(rs);
      this.wire(pc.createDataChannel('g'));
      await pc.setLocalDescription(await pc.createOffer());
      if (this.pc === pc && this.peer) this.relay({ t: 'rtc', rs, d: { type: 'offer', sdp: pc.localDescription.sdp }, to: this.peer.id });
    } catch { this.closeRtc(); }
  }
  async onRtc(m) {
    if (NO_P2P || typeof RTCPeerConnection === 'undefined') return;
    try {
      if (m.d?.type === 'offer') {
        const pc = this.makePc(m.rs);
        pc.ondatachannel = (e) => { if (this.pc === pc) this.wire(e.channel); };
        await pc.setRemoteDescription(m.d);
        await pc.setLocalDescription(await pc.createAnswer());
        if (this.pc !== pc) return;
        this.relay({ t: 'rtc', rs: m.rs, d: { type: 'answer', sdp: pc.localDescription.sdp }, to: this.peer?.id });
        for (const c of this.ice.splice(0)) await pc.addIceCandidate(c);
      } else if (m.rs === this.rs && this.pc) {
        const pc = this.pc;
        if (m.d) { await pc.setRemoteDescription(m.d); for (const c of this.ice.splice(0)) await pc.addIceCandidate(c); }
        else if (m.c) { if (pc.remoteDescription) await pc.addIceCandidate(m.c); else this.ice.push(m.c); }
      }
    } catch { /* 실패하면 중계로 계속 */ }
  }
  closeRtc() {
    this.p2p = false;
    const { dc, pc } = this;
    this.dc = null; this.pc = null;
    try { dc?.close(); } catch { /* 무시 */ }
    try { pc?.close(); } catch { /* 무시 */ }
  }

  async close() {
    if (this.closed) return;
    this.send({ t: 'bye' });
    this.closed = true;
    clearInterval(this.timer); clearTimeout(this.retry);
    document.removeEventListener('visibilitychange', this.onVis);
    removeEventListener('pagehide', this.onBye);
    const ch = this.ch; this.ch = null;
    setTimeout(() => this.closeRtc(), 200); // 인사가 나갈 시간
    try { if (ch) (await client()).removeChannel(ch); } catch { /* 무시 */ }
  }
}
