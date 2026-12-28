// parts.js — 화면 부품 등록·붙이기. 규칙은 docs/구조.md.
// 부품 파일(src/ui/app/<이름>.js): RTS.uiPart('이름', UI => { …; return { 내보낼 것 }; })
// app.js: const { 쓸 것 } = RTS.usePart(UI, '이름'). 내보낸 이름은 UI에도 더해져 다른 부품이 UI.이름으로 쓴다(값이 바뀌는 것은 get/set으로 내보낸다).
RTS.uiParts = {};
RTS.uiPart = function (name, make) { if (RTS.uiParts[name]) throw new Error('uiPart ' + name); RTS.uiParts[name] = make; };
RTS.usePart = function (UI, name) { const make = RTS.uiParts[name]; if (!make) throw new Error('usePart ' + name);
  const out = make(UI), D = Object.getOwnPropertyDescriptors(out); for (const k in D) if (k in UI) throw new Error(`usePart ${name}.${k}`);
  Object.defineProperties(UI, D); return out; };
