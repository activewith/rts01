// report-worker.js — 광맥전선 성능 보고서 받는 서버(Cloudflare Worker, 무료 요금제).
// 게임의 설정 → 성능 기록 → '보고서 올리기'가 보낸 묶음(RTS.PERF.payload)을 받아
// GitHub 저장소의 perf-reports 가지에 reports/YYYY-MM/날짜-시각-기기-버전.md 파일 하나로 남긴다.
// main 가지는 건드리지 않으므로 GitHub Pages 배포가 다시 돌지 않는다.
//
// Worker 설정(대시보드 → Settings → Variables and Secrets):
//   GH_TOKEN  (Secret, 필수)  GitHub fine-grained token. 저장소 activewith/rts01 하나만, 권한 Contents: Read and write.
//   REPO      (선택) 기본 'activewith/rts01'
//   BRANCH    (선택) 기본 'perf-reports'
//   ORIGINS   (선택) 기본 'https://rts01.activewith.net' — 쉼표로 여러 개
//
// 막는 것: 허용 주소 밖에서 온 요청, 200,000자 넘는 요청, 형식이 다른 요청, 같은 IP 20초 안 재요청(같은 서버 인스턴스 안에서만, 최선 노력).
const MAX = 200000, GAP_MS = 20000, seen = new Map();

export default {
  async fetch(req, env) {
    const origins = (env.ORIGINS || 'https://rts01.activewith.net').split(',').map(s => s.trim()).filter(Boolean);
    const origin = req.headers.get('Origin') || '', okOrigin = origins.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': okOrigin ? origin : origins[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const out = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method === 'GET') return out(200, { ok: true, service: 'kjh-rts perf report', note: 'POST only' });
    if (req.method !== 'POST') return out(405, { error: 'POST만 받습니다' });
    if (!okOrigin) return out(403, { error: '허용되지 않은 주소' });
    if (!env.GH_TOKEN) return out(500, { error: '서버에 GH_TOKEN이 없습니다' });
    if (+(req.headers.get('Content-Length') || 0) > MAX * 4) return out(413, { error: '너무 큽니다' });

    const ip = req.headers.get('CF-Connecting-IP') || '?', now = Date.now();
    if (now - (seen.get(ip) || 0) < GAP_MS) return out(429, { error: '20초 뒤 다시 올려 주세요' });

    const text = await req.text();
    if (text.length > MAX) return out(413, { error: '너무 큽니다' });
    let b; try { b = JSON.parse(text); } catch (e) { return out(400, { error: 'JSON 아님' }); }
    if (!b || b.kind !== 'perf' || typeof b.report !== 'string' || !Array.isArray(b.perf)) return out(400, { error: '형식이 다릅니다' });
    seen.set(ip, now); if (seen.size > 500) seen.clear();

    // 파일 이름: 한국 시각
    const k = new Date(now + 9 * 3600e3).toISOString(), ymd = k.slice(0, 10).replace(/-/g, ''), hms = k.slice(11, 19).replace(/:/g, '');
    const safe = s => String(s || '').replace(/[^0-9A-Za-z가-힣_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'x';
    const path = `reports/${k.slice(0, 7)}/${ymd}-${hms}-${safe(b.device)}-${safe(b.ver)}.md`;
    const md = [
      `# 성능 보고서 ${k.slice(0, 10)} ${k.slice(11, 19)} (KST)`, '',
      `- 기기: ${b.device || '?'} · 이름: ${b.name || '-'} · 버전: ${b.ver || '?'}`,
      `- 메모: ${b.memo ? String(b.memo).replace(/\s+/g, ' ') : '-'}`, '',
      '## 보고서', '', '```text', b.report.replace(/```/g, "'''"), '```', '',
      '## 원본(JSON)', '', '```json', JSON.stringify({ ver: b.ver, dev: b.dev, set: b.set, perf: b.perf, lastErr: b.lastErr, netLog: b.netLog }, null, 1), '```', ''].join('\n');

    const bytes = new TextEncoder().encode(md); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    const repo = env.REPO || 'activewith/rts01', branch = env.BRANCH || 'perf-reports';
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}`, {
      method: 'PUT',
      headers: { 'Authorization': 'Bearer ' + env.GH_TOKEN, 'Accept': 'application/vnd.github+json', 'User-Agent': 'kjh-rts-report', 'X-GitHub-Api-Version': '2022-11-28' },
      body: JSON.stringify({ message: `성능 보고서 ${b.device || ''} ${b.ver || ''}`.trim(), content: btoa(bin), branch })
    });
    if (!r.ok) { const t = (await r.text()).slice(0, 200); return out(502, { error: `GitHub ${r.status}: ${t}` }); }
    return out(200, { ok: true, path });
  }
};
