// fight01 저장소에서 만든 파일이다. 여기서 고치지 말고 fight01을 고친 뒤 node tools/op.js 로 다시 만든다.
// 뼈대·도형·만화풍 셰이더. 캐릭터 하나 = 합친 도형 하나(그리기 2번: 몸 + 외곽선)
const NB = 17;
const BONE = { pel: 0, tor: 1, head: 2, uN: 3, fN: 4, uF: 5, fF: 6, tN: 7, sN: 8, oN: 9, tF: 10, sF: 11, oF: 12, cape: 13, wN: 14, wF: 15, aux: 16 };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();

// 도형을 쌓아 하나로 합치는 도구. mat: 0 무광, 1 발광, 2 천, 3 금속
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.i = []; }
  add(pos, nor, idx, bone, at, color, o = {}) {
    const r = o.rot || [0, 0, 0]; _e.set(r[0], r[1], r[2], 'XYZ'); _q.setFromEuler(_e);
    const off = this.p.length / 3; const mt = o.mat ?? 3; _c.set(color); if (Builder.pal) Builder.pal(_c, mt);
    for (let k = 0; k < pos.length; k += 3) {
      _v.set(pos[k], pos[k + 1], pos[k + 2]).applyQuaternion(_q); this.p.push(_v.x + at[0], _v.y + at[1], _v.z + at[2]);
      _v.set(nor[k], nor[k + 1], nor[k + 2]).applyQuaternion(_q); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b); this.b.push(bone, mt);
    }
    for (const k of idx) this.i.push(k + off);
    return this;
  }
  // 모서리를 깎은 상자. top: 윗면 가로·세로 비율
  box(bone, at, [w, h, d], color, o = {}) {
    const bv = Math.min(o.bev ?? .035, w * .45, h * .45, d * .45), [tx, tz] = o.top || [1, 1], X = w / 2, Y = h / 2, Z = d / 2, pos = [], nor = [], id = {};
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let a = 0; a < 3; a++) {
      id[`${sx}${sy}${sz}${a}`] = pos.length / 3;
      const kx = sy > 0 ? tx : 1, kz = sy > 0 ? tz : 1;
      pos.push(sx * (X * kx - (a === 0 ? 0 : bv)), sy * (Y - (a === 1 ? 0 : bv)), sz * (Z * kz - (a === 2 ? 0 : bv)));
      nor.push(a === 0 ? sx : 0, a === 1 ? sy : 0, a === 2 ? sz : 0);
    }
    const idx = [], g = (x, y, z, a) => id[`${x}${y}${z}${a}`];
    const tri = (a, b, c) => { // 바깥을 보게 방향 맞춤
      const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], A = P(a), B = P(b), C = P(c);
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      (n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2])) >= 0 ? idx.push(a, b, c) : idx.push(a, c, b);
    };
    const quad = (a, b, c, d2) => { tri(a, b, c); tri(b, d2, c); };
    for (const s of [-1, 1]) {
      quad(g(s, -1, -1, 0), g(s, 1, -1, 0), g(s, -1, 1, 0), g(s, 1, 1, 0));
      quad(g(-1, s, -1, 1), g(1, s, -1, 1), g(-1, s, 1, 1), g(1, s, 1, 1));
      quad(g(-1, -1, s, 2), g(1, -1, s, 2), g(-1, 1, s, 2), g(1, 1, s, 2));
      for (const t of [-1, 1]) {
        quad(g(s, t, -1, 0), g(s, t, 1, 0), g(s, t, -1, 1), g(s, t, 1, 1));
        quad(g(s, -1, t, 0), g(s, 1, t, 0), g(s, -1, t, 2), g(s, 1, t, 2));
        quad(g(-1, s, t, 1), g(1, s, t, 1), g(-1, s, t, 2), g(1, s, t, 2));
        for (const r of [-1, 1]) tri(g(s, t, r, 0), g(s, t, r, 1), g(s, t, r, 2));
      }
    }
    return this.add(pos, nor, idx, bone, at, color, o);
  }
  geo(g, bone, at, color, o) { const r = this.add(g.attributes.position.array, g.attributes.normal.array, g.index.array, bone, at, color, o); g.dispose(); return r; }
  cyl(bone, at, [rt, rb, h], color, o = {}) { return this.geo(new THREE.CylinderGeometry(rt, rb, h, o.seg || 10), bone, at, color, o); }
  ball(bone, at, [x, y, z], color, o = {}) {
    const g = new THREE.SphereGeometry(1, o.seg || 12, o.seg2 || 9, 0, Math.PI * 2, o.a0 || 0, o.a1 || Math.PI), n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) { _v.set(n.getX(i) / x, n.getY(i) / y, n.getZ(i) / z).normalize(); n.setXYZ(i, _v.x, _v.y, _v.z); }
    g.attributes.position.array.forEach((v, i, a) => { a[i] = v * [x, y, z][i % 3]; });
    return this.geo(g, bone, at, color, o);
  }
  ring(bone, at, [R, r], color, o = {}) { return this.geo(new THREE.TorusGeometry(R, r, 6, o.seg || 18), bone, at, color, o); }
  // 천: 위에서 아래로 늘어지고 넓어짐
  cloth(bone, at, [w0, w1, h], color, o = {}) {
    const g = new THREE.BoxGeometry(.03, h, 1, 1, 5, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / h; p.setZ(i, p.getZ(i) * (w0 + (w1 - w0) * k)); p.setX(i, p.getX(i) - (o.curve || 0) * k * k - Math.cos(p.getZ(i) * 3) * .05); p.setY(i, p.getY(i) - h / 2); }
    g.computeVertexNormals(); return this.geo(g, bone, at, color, { ...o, mat: 2 });
  }
  done() {
    const g = new THREE.BufferGeometry(), N = this.p.length / 3, map = new Map(), on = new Float32Array(N * 3);
    // 외곽선용: 같은 자리 법선 평균
    for (let i = 0; i < N; i++) { const k = this.b[i * 2] + '|' + this.p.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 800)).join(); let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0, []]); for (let j = 0; j < 3; j++) a[j] += this.n[i * 3 + j]; a[3].push(i); }
    for (const a of map.values()) { const l = Math.hypot(a[0], a[1], a[2]) || 1; for (const i of a[3]) for (let j = 0; j < 3; j++) on[i * 3 + j] = a[j] / l; }
    const F = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('bm', F(this.b, 2)); g.setAttribute('on', F(on, 3));
    g.setIndex(this.p.length / 3 > 65000 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    return g;
  }
}

const GRADE = { uKey: { value: new THREE.Color('#fff3dc') }, uShade: { value: new THREE.Color('#6d6792') }, uRim: { value: new THREE.Color('#ffd58a') }, uTime: { value: 0 } };
const VS = `
uniform mat4 B[NB]; uniform float uTime; uniform float uOut; attribute vec3 color; attribute vec2 bm; attribute vec3 on;
varying vec3 vC; varying vec3 vN; varying float vM; varying vec3 vW;
void main(){ vec3 p=position; if(bm.y>1.5&&bm.y<2.5){ float k=-min(p.y,0.); p.x+=sin(uTime*7.+p.y*5.+p.z*4.)*.055*k; p.z+=sin(uTime*5.+p.y*4.)*.03*k; }
 mat4 b=B[int(bm.x+.5)]; vec4 w=b*vec4(p,1.); vec3 n=normalize(mat3(b)*(uOut>0.?on:normal));
 vC=color; vN=n; vM=bm.y; vW=w.xyz; vec4 v=viewMatrix*w; if(uOut>0.) v.xyz+=normalize(mat3(viewMatrix)*n)*uOut*(-v.z*.085);
 gl_Position=projectionMatrix*v; }`.replace('NB', NB);
const FS = `precision highp float;
uniform vec3 uKey,uShade,uRim; uniform vec4 uTint; uniform float uOut,uDim,uAlpha; varying vec3 vC; varying vec3 vN; varying float vM; varying vec3 vW;
void main(){ if(uOut>0.){ gl_FragColor=vec4(mix(vC*.13,uTint.rgb,uTint.a*.6)*uDim,uAlpha); return; }
 vec3 N=normalize(vN), V=normalize(cameraPosition-vW), L=normalize(vec3(-.45,.8,.62)); float d=dot(N,L);
 float a=smoothstep(-.02,.06,d)*.62+smoothstep(.5,.6,d)*.38; vec3 c=vC*mix(uShade,uKey,a);
 if(vM>2.5){ float s=pow(max(dot(N,normalize(L+V)),0.),22.); c+=(.16+vC*.5)*smoothstep(.35,.5,s); }
 float r=pow(1.-max(dot(N,V),0.),2.6)*smoothstep(-.3,.6,N.x*.7+N.y*.5); c+=uRim*smoothstep(.3,.55,r)*.5;
 if(vM>.5&&vM<1.5) c=vC*1.12+.1;
 gl_FragColor=vec4(mix(c,uTint.rgb,uTint.a)*uDim,uAlpha); }`;
function toonMesh(geo, { outline = .011, dim = 1, bones } = {}) {
  const B = { value: bones || Array.from({ length: NB }, () => new THREE.Matrix4()) }, uTint = { value: new THREE.Vector4(0, 0, 0, 0) }, uDim = { value: dim }, uAlpha = { value: 1 };
  const mk = (out, side) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side, uniforms: { ...GRADE, B, uTint, uDim, uAlpha, uOut: { value: out } } });
  const g = new THREE.Group(), a = new THREE.Mesh(geo, mk(0, THREE.FrontSide)); a.frustumCulled = false; g.add(a);
  if (outline) { const b = new THREE.Mesh(geo, mk(outline, THREE.BackSide)); b.frustumCulled = false; g.add(b); }
  g.bones = B.value; g.tint = uTint.value; g.dim = uDim; g.alpha = uAlpha;
  g.fade = (v) => { uAlpha.value = v; g.children.forEach((m) => { m.material.transparent = v < 1; }); };
  g.drop = () => g.children.forEach((m) => m.material.dispose());
  return g;
}

// ── 자세 ── r 전체 기울기(뒤로 넘어짐 +) l 높이 le 상체 숙임 tw 상체 틀기 hd 고개 / n 가까운 쪽 f 먼 쪽: s 어깨 e 팔꿈치 a 벌림 h 엉덩이 k 무릎 / sp 몸 돌리기
const PK = ['r', 'l', 'le', 'tw', 'hd', 'ns', 'ne', 'na', 'fs', 'fe', 'fa', 'nh', 'nk', 'fh', 'fk', 'sp'];
const REST = { le: .14, tw: -.35, ns: .35, ne: 1.75, na: .25, fs: .8, fe: 1.45, fa: .15, nh: -.38, nk: .3, fh: .42, fk: .5 };
const pz = (o) => { const q = { ...REST, ...o }; return PK.map((k) => q[k] || 0); };
const POSE = {
  idle: pz({}), relax: pz({ ns: .1, ne: .35, fs: .12, fe: .3, tw: -.1, le: .03, nh: -.12, nk: .05, fh: .16, fk: .1 }),
  jump: pz({ ns: .9, ne: 1.3, na: .6, fs: -.5, fe: 1, fa: .6, nh: .9, nk: 1.6, fh: .25, fk: 1.1, le: .25 }),
  jab: pz({ le: .22, tw: -.75, fs: 1.42, fe: .03, fa: 0, ns: .5, ne: 2, nh: -.5, nk: .2, fh: .55, fk: .55 }),
  cross0: pz({ tw: -.9, ns: -.5, ne: 1.9, le: 0 }), cross: pz({ le: .32, tw: .85, ns: 1.3, ne: .05, na: 0, fs: .4, fe: 2.1, nh: -.65, nk: .15, fh: .6, fk: .75 }),
  hook0: pz({ tw: -1.1, ns: .3, ne: 1.2, na: 1, le: .05 }), hook: pz({ le: .3, tw: 1.2, ns: 1.35, ne: .7, na: .5, fs: .2, fe: 1.9, nh: -.6, nk: .1, fh: .65, fk: .8 }),
  kick0: pz({ le: -.1, nh: .9, nk: 1.9, fh: .05, fk: .2, tw: -.2 }), kick: pz({ le: -.62, nh: 1.75, nk: .02, fh: -.12, fk: .12, tw: .4, ns: -.5, ne: .7, na: .7, fs: .5, fe: 1.6, hd: .3 }),
  up0: pz({ le: .55, ns: -.3, ne: 1.4, tw: -.8, nh: -.3, nk: .9, fh: .8, fk: 1.4 }), up: pz({ le: -.25, tw: .9, ns: 2.75, ne: .25, na: 0, fs: -.2, fe: 1.5, l: .15, nh: .7, nk: 1.5, fh: 0, fk: .1, hd: .3 }),
  knee0: pz({ le: .2, fs: 1.5, fe: .5, ns: 1.45, ne: .6, nh: -.6, nk: .5 }), knee: pz({ le: -.1, fs: 1.15, fe: 1, ns: 1.1, ne: 1.1, nh: 1.65, nk: 1.9, fh: -.05, fk: .05, l: .05 }),
  grab: pz({ le: .2, fs: 1.45, fe: .35, fa: -.05, ns: 1.4, ne: .45, na: -.05, tw: 0 }),
  lift: pz({ le: -.25, fs: 2.9, fe: .25, ns: 2.9, ne: .25, tw: 0, nh: -.25, nk: .3, fh: .4, fk: .5 }),
  toss: pz({ le: .75, fs: 1.4, fe: .1, ns: 1.5, ne: .1, tw: .2, nh: -.7, nk: .2, fh: .7, fk: .9 }),
  tossB: pz({ le: -.9, fs: 2.9, fe: .2, ns: 2.9, ne: .2, tw: 0, nh: .3, nk: 1, fh: .5, fk: 1.2, hd: -.3 }),
  drop0: pz({ le: .2, fs: .9, fe: .9, ns: .9, ne: .9, nh: .6, nk: 1.2, fh: .8, fk: 1.5, tw: 0 }), drop: pz({ le: .25, fs: .6, fe: .7, ns: .6, ne: .7, nh: 1.45, nk: 1.5, fh: 1.5, fk: 1.5, tw: 0 }),
  dash: pz({ le: .7, tw: .8, ns: 1.5, ne: .9, na: .2, fs: -.6, fe: 1, nh: -.9, nk: .3, fh: .9, fk: 1 }),
  air: pz({ le: -.25, nh: 1.45, nk: .05, fh: .5, fk: 1.9, ns: -.4, ne: 1, na: .8, fs: .7, fe: 1.5, fa: .5 }),
  airN: pz({ le: .45, tw: .8, ns: 1.1, ne: .1, fs: -.3, fe: 1.2, nh: .5, nk: 1.5, fh: .9, fk: 1.7 }),
  spin: pz({ le: 0, tw: 0, ns: .1, ne: .05, na: 1.5, fs: .1, fe: .05, fa: 1.5, nh: -.1, nk: .1, fh: .2, fk: .3 }),
  spinK: pz({ le: .2, tw: 0, ns: .1, ne: .4, na: 1.2, fs: .1, fe: .4, fa: 1.2, nh: 1.5, nk: .05, fh: 0, fk: .1 }),
  cast0: pz({ le: -.15, tw: -.6, ns: -.6, ne: 1.5, fs: -.5, fe: 1.6, nh: -.4, nk: .5, fh: .5, fk: .9 }), cast: pz({ le: .25, tw: .1, ns: 1.45, ne: .05, fs: 1.45, fe: .05, na: -.1, fa: -.1, nh: -.75, nk: .1, fh: .7, fk: .85 }),
  sky: pz({ le: -.2, tw: 0, ns: 2.7, ne: .2, na: .35, fs: 2.7, fe: .2, fa: .35, nh: -.15, nk: .1, fh: .2, fk: .15, hd: .35 }),
  slam0: pz({ le: -.35, ns: 3, ne: .5, fs: 3, fe: .5, tw: 0, nh: -.2, nk: .2, fh: .4, fk: .4 }), slam: pz({ le: .95, ns: 1, ne: .1, fs: 1, fe: .1, tw: 0, nh: -.6, nk: .7, fh: .9, fk: 1.5 }),
  hurt: pz({ le: -.42, tw: .3, hd: -.3, ns: .5, ne: .7, na: .5, fs: .2, fe: .8, fa: .4, nh: -.5, nk: .5, fh: .3, fk: .4 }), hurt2: pz({ le: .7, tw: -.2, hd: .3, ns: .6, ne: 1.4, fs: .6, fe: 1.5, nh: -.3, nk: .6, fh: .5, fk: .9 }),
  fall: pz({ r: 1.05, le: -.2, ns: 1.6, ne: .3, na: .7, fs: 1.9, fe: .3, fa: .5, nh: .6, nk: .6, fh: .9, fk: .5, tw: 0 }), lie: pz({ r: 1.52, le: 0, ns: .2, ne: .2, na: 1.1, fs: .2, fe: .2, fa: 1.1, nh: .1, nk: .15, fh: .3, fk: .6, tw: 0 }),
  flip: pz({ r: 2.9, l: .5, le: 0, ns: 2.4, ne: .3, na: .6, fs: 2.4, fe: .3, fa: .5, nh: .3, nk: .5, fh: .5, fk: .9, tw: 0 }), held: pz({ le: .25, hd: .25, ns: .5, ne: .5, na: .4, fs: .6, fe: .5, tw: 0, nh: -.15, nk: .3, fh: .15, fk: .35 }),
  up1: pz({ le: .8, nh: -.3, nk: 1.3, fh: 1.1, fk: 1.9, ns: .8, ne: .4, fs: .9, fe: .3 }),
  guard: pz({ le: .3, ns: 1.5, ne: 2, na: -.25, fs: 1.6, fe: 1.9, fa: -.2, tw: 0, nh: -.35, nk: .6, fh: .45, fk: .8 }), roll: pz({ r: -1.2, le: .9, ns: .9, ne: 1.6, fs: .9, fe: 1.6, nh: 1.5, nk: 2, fh: 1.5, fk: 2, tw: 0 }),
  win: pz({ le: -.1, tw: .2, ns: 2.85, ne: .15, na: .1, fs: -.15, fe: 1.3, fa: .5, nh: -.1, nk: .05, fh: .2, fk: .15, hd: .2 }),
  stab0: pz({ tw: -1, ns: -.7, ne: 1.9, na: .4, le: -.15, nh: -.4, nk: .5, fh: .4, fk: .6 }),
  aim: pz({ le: .05, tw: .35, ns: 1.35, ne: .15, fs: 1.2, fe: .8, na: 0 }), charge: pz({ le: 1.05, tw: .5, ns: .5, ne: 1.9, fs: .3, fe: 1.7, nh: -.5, nk: .9, fh: .9, fk: 1.4, hd: .2 }),
  slide: pz({ r: .95, le: -.1, nh: 1.1, nk: .05, fh: .9, fk: 1.6, ns: -.3, ne: .5, na: .8, fs: .6, fe: .6, tw: 0 }), pick: pz({ le: 1.1, ns: .9, ne: .1, nh: -.3, nk: 1, fh: .9, fk: 1.7 }),
};
const T = (m, par, x, y, z, rx, ry, rz, ord, s) => { _e.set(rx, ry, rz, ord || 'XYZ'); _q.setFromEuler(_e); _v.set(x, y, z); _s.setScalar(s || 1); m.compose(_v, _q, _s); if (par) m.premultiply(par); return m; };
const _root = new THREE.Matrix4();
// 자세 → 뼈대 행렬
function solve(B, a, D, t) {
  const p = a.pose, [r, l, le, tw, hd, ns, ne, na, fs, fe, fa, nh, nk, fh, fk, sp] = p, air = a.y > .02, k = Math.min(1, Math.abs(Math.sin(r)) * 1.05);
  const st = D.th + D.sh + D.ft, ex = (h, n) => D.th * Math.cos(h) + D.sh * Math.cos(h - n) + D.ft, stand = air || D.hover ? st : Math.max(ex(nh, nk), ex(fh, fk));
  T(_root, null, a.x, a.y, a.z, 0, a.yaw + sp, 0, 'XYZ', D.scale);
  const hov = D.hover ? D.hover + Math.sin(t * 3 + (a.id || 0)) * .05 : 0, py = (stand + hov) * (1 - k) + (D.fat || .3) * k + l;
  T(B[0], _root, a.ox || 0, py, 0, 0, 0, r);
  T(B[1], B[0], 0, .06, 0, 0, tw, -le - (D.lean || 0), 'YZX');
  T(B[2], B[1], D.neckX || 0, D.neck, 0, 0, -tw * .75, le * .75 + hd + (D.lean || 0) * .9, 'YZX');
  const arm = (i, s, S, E, A) => { T(B[i], B[1], D.shX || 0, D.shY, s * D.shZ, -A * s, 0, S, 'ZXY'); T(B[i + 1], B[i], 0, -D.ua, 0, 0, 0, E); T(B[i === 3 ? 14 : 15], B[i + 1], 0, -D.fa, 0, 0, 0, a.wrot || 0); };
  arm(3, 1, ns, ne, na); arm(5, -1, fs, fe, fa);
  const leg = (i, s, H, K) => { T(B[i], B[0], 0, 0, s * D.hip, -.06 * s, 0, H, 'ZXY'); T(B[i + 1], B[i], 0, -D.th, 0, 0, 0, -K); T(B[i + 2], B[i + 1], 0, -D.sh, 0, 0, 0, air || k > .3 ? -.35 : K - H); };
  leg(7, 1, nh, nk); leg(10, -1, fh, fk);
  T(B[13], B[1], -(D.capeX || .17), D.shY + .04, 0, 0, 0, -(a.sway || 0) - .12 + le * .6);
  if (D.auxAt) T(B[16], B[D.auxB ?? 2], ...D.auxAt, D.auxR === 'x' ? t * (a.auxV || 3) : 0, D.auxR === 'y' ? t * (a.auxV || 1.6) : 0, D.auxR === 's' ? -(a.sway || 0) * .7 : 0);
  else B[16].copy(B[2]);
}
