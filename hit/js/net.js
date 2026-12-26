// 2명부터 5명까지 만나는 방. js/net.js의 Room은 둘만 이어 줘서 이 게임은 따로 써요. 차례대로 하는 게임이라 Supabase 채널로만 주고받아요.
// - 모두가 2초마다 'hi'로 자기 소식(캐릭터, 준비했는지, 어디까지 받았는지)을 알려요. 먼저 들어온 사람이 방장(lead)이에요.
// - 판의 규칙은 한 사람(host)이 맡고, 가린 상태(view)를 모두에게, 숨긴 카드는 그 사람에게만 보내요.
import * as CFG from '../../js/config.js';
import { client } from '../../js/net.js';
import { BUILD } from '../../js/update.js';

const now = () => performance.now(), rid = () => Math.random().toString(36).slice(2, 10);
export const GONE = 8000; // 이만큼 소식이 없으면 나간 것으로 봐요 (잠깐 다른 앱을 보고 와도 괜찮게)

export class Party {
  // cb: { change(why, id) 사람이나 소식이 바뀜, msg(m, from), status(글자), hi() 내 소식 }
  constructor(code, cb, game) {
    this.code = code; this.cb = cb; this.topic = `${CFG.CHANNEL_PREFIX}${game}:${code}`; this.me = rid(); this.nonce = rid(); this.t0 = Date.now();
    const key = `cheekbite:id:${game}:${code}`; // 새로고침해도 같은 사람, 같은 순서
    try { const [id, t0] = (sessionStorage.getItem(key) || '').split(' '); if (id && +t0) { this.me = id; this.t0 = +t0; } sessionStorage.setItem(key, `${this.me} ${this.t0}`); } catch { /* 사생활 보호 모드 */ }
    this.key = key; this.all = new Map(); this.status = 'connecting'; this.closed = false; this.sent = 0; this.tick = now(); this.odd = 0; this.woke = -1e9;
    this.onVis = () => { if (!document.hidden && now() - this.tick > 2500) this.rejoin(); };
    this.onBye = () => this.relay({ t: 'bye' });
    document.addEventListener('visibilitychange', this.onVis); addEventListener('pagehide', this.onBye);
    this.timer = setInterval(() => this.beat(), 500); this.join();
  }
  set(st) { if (this.status !== st) { this.status = st; this.cb.status(st); } }
  order() { return [[this.t0, this.me], ...[...this.all].map(([id, p]) => [p.t0, id])].sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map((x) => x[1]); } // 들어온 순서대로 이름표. 나도 들어 있어요
  u(id) { return id === this.me ? this.cb.hi() : this.all.get(id)?.u; } // 그 사람의 마지막 소식
  has(id) { return id === this.me || this.all.has(id); }
  get leadId() { return this.order()[0]; }
  get lead() { return this.leadId === this.me; }
  get alone() { return !this.all.size; }
  get napped() { return now() - this.woke < 6000; } // 다른 앱을 보다가 막 돌아왔는지

  async join() {
    const turn = (this.turn = (this.turn || 0) + 1); this.set('connecting');
    try {
      const c = await client(); if (this.closed || turn !== this.turn) return;
      const ch = c.channel(this.topic, { config: { broadcast: { self: false, ack: false } } }); this.ch = ch; this.joined = false;
      ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (this.ch === ch) this.recv(payload); });
      ch.subscribe((st) => {
        if (this.ch !== ch) return;
        if (st === 'SUBSCRIBED') { this.joined = true; this.at = now(); this.set('online'); this.hello(true); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { this.joined = false; this.set('retry'); clearTimeout(this.retry); this.retry = setTimeout(() => this.rejoin(), 2500); }
      });
    } catch { this.set('retry'); clearTimeout(this.retry); this.retry = setTimeout(() => this.rejoin(), 3000); }
  }
  async rejoin() {
    if (this.closed) return; clearTimeout(this.retry); const old = this.ch; this.ch = null; this.joined = false; this.tick = now();
    if (old) { try { (await client()).removeChannel(old); } catch { /* 이미 끊긴 채널 */ } }
    this.join();
  }
  // ask: 새로 들어왔으니 모두 바로 답해 달라는 뜻
  hello(ask = false) { this.relay({ t: 'hi', p: BUILD.rules, t0: this.t0, u: this.cb.hi(), ...(ask && { ask: 1 }) }); }
  beat() {
    const gap = now() - this.tick; this.tick = now();
    if (gap > 4000) { this.woke = now(); for (const p of this.all.values()) p.last += gap; } // 내 휴대폰이 잠깐 쉬었던 것이라 남을 탓하지 않아요
    for (const [id, p] of this.all) if (this.joined && now() - p.last > GONE) { this.all.delete(id); this.cb.change('gone', id, p); }
    if (this.odd && now() - this.odd > 6000) { this.odd = 0; this.set('online'); }
    if (this.joined && now() - this.sent > 2000) this.hello();
  }
  relay(m) { if (!this.joined || !this.ch) return; if (m.t === 'hi') this.sent = now(); this.ch.send({ type: 'broadcast', event: 'm', payload: { ...m, f: this.me, n: this.nonce } }); }
  recv(m) {
    if (!m || typeof m.f !== 'string') return;
    if (m.f === this.me) { // 탭을 복사해서 이름표가 같아졌으면 나중 쪽이 새로 받아요
      if (m.n !== this.nonce && m.t === 'hi' && this.nonce > m.n) { this.me = rid(); this.t0 = Date.now(); try { sessionStorage.setItem(this.key, `${this.me} ${this.t0}`); } catch { /* 무시 */ } this.hello(true); this.cb.change('me'); }
      return;
    }
    if (m.to && m.to !== this.me) return;
    if (m.t === 'hi') {
      const p = m.p || 1; if (p !== BUILD.rules) { this.odd = now(); this.set(p > BUILD.rules ? 'older' : 'newer'); return; }
      if (this.odd) { this.odd = 0; this.set('online'); }
      if (!Number.isFinite(m.t0) || !m.u || typeof m.u !== 'object') return;
      const was = this.all.get(m.f); this.all.set(m.f, { t0: m.t0, u: m.u, last: now() }); if (m.ask) this.hello();
      this.cb.change(was ? 'news' : 'come', m.f); return;
    }
    const from = this.all.get(m.f);
    if (m.t === 'bye') { if (from) { this.all.delete(m.f); this.cb.change('bye', m.f, from); } return; }
    if (!from) { this.hello(true); return; } from.last = now(); this.cb.msg(m, m.f);
  }
  async close() {
    if (this.closed) return; this.relay({ t: 'bye' }); this.closed = true; clearInterval(this.timer); clearTimeout(this.retry);
    document.removeEventListener('visibilitychange', this.onVis); removeEventListener('pagehide', this.onBye);
    try { sessionStorage.removeItem(this.key); } catch { /* 무시 */ }
    const ch = this.ch; this.ch = null; try { if (ch) (await client()).removeChannel(ch); } catch { /* 무시 */ }
  }
}
