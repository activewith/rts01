// 온라인 연결. Claude 안에서는 실시간 방, 개인 도메인 등 밖에서는 기기 간 직접 연결(PeerJS)을 쓴다.
// 위층(main.js)은 send(내 상태) / onState(상대 id, 상태) / onLeft(상대 id)만 알면 된다.
(function (root) {
const PEER_JS = root.PEER_JS_URL || 'vendor/peerjs.min.js';
// 직접 연결이 막히는 망(LTE 등)에서는 중계 서버가 대신 전달한다. 엑스커맨더(rts01)와 같은 Metered 무료 계정이라 월 500MB를 두 게임이 나눠 쓴다.
// 키는 공개 코드에 들어간다. 받기에 실패하면 PeerJS 기본 설정으로 연결한다.
const TURN_URL = root.TURN_URL === undefined ? 'https://activewith.metered.live/api/v1/turn/credentials?apiKey=32e536f66c0e0d31bf2b6d5eda04ff5e39f0' : root.TURN_URL;
const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
let ice = null, iceAt = 0;
async function peerOpt() {
  if (root.PEER_OPT) return root.PEER_OPT;
  if (TURN_URL && (!ice || Date.now() - iceAt > 3600e3)) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
    try { const r = await fetch(TURN_URL, { cache: 'no-store', signal: ctl.signal }), l = r.ok ? await r.json() : null; if (Array.isArray(l) && l.length) { ice = STUN.concat(l); iceAt = Date.now(); } } catch (e) {} finally { clearTimeout(t); }
  }
  return ice ? { debug: 0, config: { iceServers: ice } } : { debug: 0 };
}
const inClaude = () => !!(root.claude && root.claude.use);
const late = (ms, why) => new Promise((_, no) => setTimeout(() => no(new Error(why)), ms));
let roomNs = null;
if (inClaude()) roomNs = root.claude.use('room').catch(() => null);

async function claudeLink(code, host, on) {
  const room = await Promise.race([roomNs, late(15000, "The connection timed out.")]);
  if (!room) throw new Error("Live rooms aren't available here. Sign in to Claude and check that you were invited.");
  let R; try { R = await room.join('walkcmd-' + code); } catch (e) { throw new Error("Couldn't join the room. Check your sign-in and invitation. (" + (e && e.code || "error") + ')'); }
  const seen = new Map();
  const off = R.onPeers(ch => {
    for (const p of ch.peers) { if (p.sameTab || p.kind !== 'viewer') continue; const s = p.presence && p.presence.s; if (s && typeof s === 'object' && seen.get(p.peer) !== s) { seen.set(p.peer, s); on.state(p.peer, s); } }
    for (const p of ch.left) if (!p.sameTab) { seen.delete(p.peer); on.left(p.peer); }
  }, () => on.down("Connection lost."));
  return { send: s => { R.presence({ s }).catch(() => {}); }, close: () => { off(); R.leave().catch(() => {}); } };
}
function script(u) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error("Couldn't load the connection module. Check your internet.")); document.head.append(s); }); }
async function peerLink(code, host, on) {
  if (!root.Peer) await script(PEER_JS);
  const opt = await peerOpt();
  const id = 'walk-commander-' + code, P = host ? new root.Peer(id, opt) : new root.Peer(opt), conns = new Set();
  let closed = false;
  const wire = c => { c.on('open', () => conns.add(c)); c.on('data', d => { if (d && typeof d === 'object') on.state(c.connectionId, d); }); const bye = () => { if (conns.delete(c)) on.left(c.connectionId); }; c.on('close', bye); c.on('error', bye); };
  await Promise.race([new Promise((ok, no) => {
    P.on('error', e => { no(new Error(e.type === 'unavailable-id' ? 'taken' : e.type === 'peer-unavailable' ? "There is no room with that number." : "Couldn't connect. (" + e.type + ')')); });
    P.on('open', () => { if (host) { P.on('connection', wire); ok(); } else { const c = P.connect(id, { reliable: true }); wire(c); c.on('open', ok); } });
  }), late(25000, "The connection timed out. Check the number and your internet.")]).catch(e => { P.destroy(); throw e; });
  P.on('disconnected', () => { if (!closed) try { P.reconnect(); } catch (e) {} });
  return { send: s => conns.forEach(c => { if (c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 2e5)) c.send(s); }), close: () => { closed = true; P.destroy(); } };
}
root.Net = { inClaude, open: (code, host, on) => (inClaude() ? claudeLink : peerLink)(code, host, on) };
})(window);
