#!/usr/bin/env python3
"""특별 작전 그림 들여오기: AI 그림 도구로 만든 원본 → art/sp/<이름>.webp(큰 판) + <이름>-s.webp(저사양) + meta.json.

  python3 tools/spart_import.py 원본1.png 원본2.png ...          # 파일 이름에 이름표(hero_cadet 등)가 들어 있으면 그대로 쓴다
  python3 tools/spart_import.py --name boss_train 아무이름.png    # 이름을 직접 줄 때(파일 하나)

하는 일
- 캐릭터·보스·동료(hero_, face_, boss_, comp_): 투명 배경이 아니면 가장자리에서 이어진 단색 배경(초록 키 색·흰색 등)을 지운다.
  몸 안쪽의 같은 색(흰 갑옷 등)은 가장자리와 이어지지 않으므로 남는다. 그다음 그림 둘레를 잘라 낸다.
- 배경은 Gemini의 오른쪽 아래 별 표시가 있으면 지운다(tools/gemini_mark.png).
- 가로 배경(bg_mine, bg_train, bg_fortress): 16:9로 가운데를 자른다. 세로 배경(bg_shaft, bg_canyon, bg_sky): 2:3으로 자른다.
- 영웅 그림은 얼굴 자리(대사 상자·화면 정보에 쓰는 동그란 얼굴)를 어림해 meta.json에 적는다. 어긋나면 meta.json의 face [x, y, 크기](0~1)를 손으로 고친다.
"""
import argparse, json, os, re, sys
import numpy as np
from PIL import Image

NAMES = ['hero_ironcadet_run', 'hero_sporecadet_run', 'hero_ironcadet', 'hero_sporecadet', 'hero_belka', 'hero_sera', 'hero_cadet_runshot', 'hero_cadet_run', 'hero_hanbyeol', 'hero_cadet', 'face_mir', 'comp_rifle', 'comp_gren', 'comp_medic', 'comp_tank', 'comp_gunship', 'bg_mine', 'bg_train', 'bg_fortress', 'bg_shaft', 'bg_canyon', 'bg_sky', 'boss_driller', 'boss_train', 'boss_guardian']
SIDE_BG = {'bg_mine', 'bg_train', 'bg_fortress'}
VERT_BG = {'bg_shaft', 'bg_canyon', 'bg_sky'}
# 큰 판의 긴 변 / 작은 판의 긴 변(픽셀)
SIZE = {'hero': (1200, 560), 'face': (512, 192), 'boss': (900, 420), 'side': (1280, 640), 'vert': (1080, 540), 'comp': (600, 240), 'strip': (2400, 1120)}
STRIP = {'hero_cadet_run', 'hero_ironcadet_run', 'hero_sporecadet_run'}
# 요청문에서 몸에 밝은 초록을 쓰지 않게 한 그림: 둘러싸인 초록(빛 고리 안쪽, 더듬이 사이)도 배경으로 지운다
HOLES = {'hero_belka', 'hero_ironcadet', 'hero_ironcadet_run', 'hero_sera', 'hero_sporecadet', 'hero_sporecadet_run'}  # 여러 칸(달리기 순서) 그림: 칸을 찾아 같은 너비·같은 바닥선으로 다시 붙인다


def kind(name):
    if name in SIDE_BG: return 'side'
    if name in VERT_BG: return 'vert'
    if name in STRIP: return 'strip'
    return name.split('_')[0]


def remove_bg(im, tol=38, holes=False):
    """가장자리와 이어진 단색 배경을 투명하게. 이미 투명 배경이면 그대로."""
    a = np.array(im.convert('RGBA'))
    if (a[..., 3] < 250).mean() > 0.05: return Image.fromarray(a)
    rgb = a[..., :3].astype(np.int16)
    h, w = rgb.shape[:2]
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    key = np.median(edge, axis=0)
    near = np.abs(rgb - key).max(axis=2) < tol
    # 가장자리에서 시작해 near 픽셀을 따라 번진다(OpenCV가 있으면 빠르게, 없으면 numpy로 반복 팽창)
    try:
        import cv2
        n, lab = cv2.connectedComponents(near.astype(np.uint8), connectivity=4)
        ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        ids = ids[ids != 0]
        bg = np.isin(lab, ids) & near
        if holes: bg = near.copy()  # 몸에 초록이 없는 그림: 고리 안쪽처럼 둘러싸인 초록도 배경
    except ImportError:
        bg = np.zeros_like(near); bg[0] = near[0]; bg[-1] = near[-1]; bg[:, 0] = near[:, 0]; bg[:, -1] = near[:, -1]
        while True:
            g = bg.copy(); g[1:] |= bg[:-1]; g[:-1] |= bg[1:]; g[:, 1:] |= bg[:, :-1]; g[:, :-1] |= bg[:, 1:]; g &= near
            if (g == bg).all(): break
            bg = g
        if holes: bg = near.copy()
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    # 경계 1~2픽셀을 부드럽게, 초록 키 색 번짐을 줄인다
    im2 = Image.fromarray(alpha).filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(0.8))
    al = np.minimum(alpha, np.array(im2))
    out = a.copy(); out[..., 3] = al
    if key[1] > key[0] + 40 and key[1] > key[2] + 40:  # 초록 키: 가장자리 픽셀의 초록을 눌러 준다
        edge_px = (al > 0) & (al < 255)
        g = out[..., 1].astype(np.int16); rb = np.maximum(out[..., 0], out[..., 2]).astype(np.int16)
        out[..., 1] = np.where(edge_px, np.minimum(g, rb), g).astype(np.uint8)
        # 빛무리 번짐(2026-12-13): 몸 안쪽이라도 초록이 빨강·파랑보다 크게 앞서는 픽셀은 초록 배경이 섞인 빛(고리·칼날 빛·포자 빛)이다.
        # 초록을 빨강·파랑 쪽으로 누르고, 많이 섞였을수록 투명하게 해서 빛무리가 형광 초록으로 남지 않게 한다(청록 연산핵처럼 파랑도 높은 색은 그대로)
        g = out[..., 1].astype(np.float32); rb = np.maximum(out[..., 0], out[..., 2]).astype(np.float32); e = g - rb
        spill = np.clip((e - 30) / 140, 0, 1)
        try:  # 배경에서 24픽셀 안쪽까지만(빛무리는 배경 바로 곁에 있다). 몸 한가운데 일부러 칠한 초록은 남긴다
            import cv2
            near_bg = cv2.distanceTransform((~bg).astype(np.uint8), cv2.DIST_L2, 3) < 24
        except ImportError:
            near_bg = np.ones_like(bg)
        spill = np.where(near_bg | holes, spill, 0)  # 몸에 초록이 없는 그림(holes)은 어디든
        out[..., 1] = np.where(e > 30, rb + 30 * (1 - spill), g).clip(0, 255).astype(np.uint8)
        out[..., 3] = (out[..., 3].astype(np.float32) * (1 - .9 * spill)).astype(np.uint8)
    return Image.fromarray(out)


MARK = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gemini_mark.png')


def unmark(im):
    """Gemini 그림의 오른쪽 아래 별 표시(반투명 흰색, 오른쪽·아래 끝에서 120px 안쪽이 가운데)를 섞기를 거꾸로 풀어 지운다.
    표시 모양은 tools/gemini_mark.png(100x100 투명도). 그 자리가 거의 그대로면(표시 없음) 손대지 않는다."""
    if not os.path.exists(MARK): return im
    al = np.array(Image.open(MARK)).astype(np.float32) / 255
    a = np.array(im.convert('RGB')).astype(np.float32); H, W = a.shape[:2]
    y0, x0 = H - 170, W - 170
    if y0 < 0 or x0 < 0: return im
    r = a[y0:y0 + 100, x0:x0 + 100]
    # 표시가 있는지: 표시 자리가 둘레보다 밝아야 한다
    inner, ring = al > 0.15, (al == 0)
    if r[inner].mean() - r[ring].mean() < 6: return im
    A = al[..., None]
    a[y0:y0 + 100, x0:x0 + 100] = ((r - A * 255) / (1 - A)).clip(0, 255)
    return Image.fromarray(a.astype(np.uint8))


def unmark_rgba(im):
    """투명 배경 그림의 별 표시: 빈 자리에 표시만 있으면 지우고(투명), 그림과 겹치면 색을 거꾸로 풀어 준다."""
    if not os.path.exists(MARK) or im.mode != 'RGBA': return im
    al = np.array(Image.open(MARK)).astype(np.float32) / 255
    a = np.array(im).astype(np.float32); H, W = a.shape[:2]
    y0, x0 = H - 170, W - 170
    if y0 < 0 or x0 < 0: return im
    r = a[y0:y0 + 100, x0:x0 + 100]; A = al[..., None]
    only = (al > 0) & (r[..., 3] <= al * 255 + 12)       # 표시만 있는 자리
    solid = (al > 0) & (r[..., 3] >= 250)                # 그림 위에 표시가 덮인 자리
    r[only, 3] = 0
    r[..., :3] = np.where(solid[..., None], ((r[..., :3] - A * 255) / (1 - A)).clip(0, 255), r[..., :3])
    a[y0:y0 + 100, x0:x0 + 100] = r
    return Image.fromarray(a.astype(np.uint8))


def trim(im, pad=0.02):
    a = np.array(im)[..., 3]
    ys, xs = np.where(a > 16)
    if len(xs) == 0: return im
    h, w = a.shape; p = int(max(w, h) * pad)
    return im.crop((max(0, xs.min() - p), max(0, ys.min() - p), min(w, xs.max() + 1 + p), min(h, ys.max() + 1 + p)))


def crop_ratio(im, rw, rh):
    w, h = im.size
    if w / h > rw / rh: nw = round(h * rw / rh); x = (w - nw) // 2; return im.crop((x, 0, x + nw, h))
    nh = round(w * rh / rw); y = (h - nh) // 2; return im.crop((0, y, w, y + nh))


def fit(im, long_side):
    w, h = im.size; k = long_side / max(w, h)
    return im if k >= 1 else im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)


def split_strip(im, want=4):
    """투명 배경 여러 칸 그림 → (칸 수, 같은 크기 칸을 가로로 붙인 그림). 칸 사이 빈 세로줄로 나누고, 칸마다 가로 가운데·바닥을 맞춘다.
    칸이 want개로 안 나뉘면 전체 너비를 want등분한다."""
    a = np.array(im)[..., 3] > 24
    col = a.any(axis=0); segs = []; x = 0; W = len(col)
    while x < W:
        if col[x]:
            s0 = x
            while x < W and col[x]: x += 1
            segs.append([s0, x])
        else: x += 1
    segs = [s for s in segs if s[1] - s[0] > W * 0.03]           # 작은 부스러기 무시
    while len(segs) > want:                                       # 가장 가까운 두 조각 합치기(총구 불꽃 등)
        gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]; i = int(np.argmin(gaps)); segs[i] = [segs[i][0], segs[i + 1][1]]; del segs[i + 1]
    if len(segs) != want: segs = [[round(W * i / want), round(W * (i + 1) / want)] for i in range(want)]
    rows = np.where(a.any(axis=1))[0]; top, bot = rows.min(), rows.max() + 1
    crops = []
    for s0, s1 in segs:
        c = im.crop((s0, top, s1, bot)); ca = np.array(c)[..., 3] > 24; cs = np.where(ca.any(axis=0))[0]
        crops.append(c.crop((cs.min(), 0, cs.max() + 1, c.size[1])) if len(cs) else c)
    fw = max(c.size[0] for c in crops); fh = bot - top
    out = Image.new('RGBA', (fw * len(crops), fh), (0, 0, 0, 0))
    for i, c in enumerate(crops): out.paste(c, (i * fw + (fw - c.size[0]) // 2, fh - c.size[1]), c)
    return len(crops), out


def face_box(im):
    """영웅 전신에서 머리 자리를 어림: 맨 위 13% 줄에 있는 그림의 가운데, 크기는 키의 19%."""
    a = np.array(im)[..., 3] > 40
    ys, xs = np.where(a)
    if len(xs) == 0: return [0.5, 0.15, 0.3]
    top, bot = ys.min(), ys.max(); H = bot - top + 1; w, h = im.size
    band = a[top: top + int(H * 0.13)]
    cols = np.where(band.any(axis=0))[0]
    cx = (cols.min() + cols.max()) / 2 if len(cols) else w / 2
    size = H * 0.19; cy = top + size * 0.5
    return [round(cx / w, 4), round(cy / h, 4), round(size / h, 4)]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='+'); ap.add_argument('--name'); ap.add_argument('--out', default='art/sp'); ap.add_argument('--quality', type=int, default=84)
    o = ap.parse_args()
    if o.name and len(o.files) != 1: sys.exit('--name은 파일 하나에만 쓸 수 있습니다')
    os.makedirs(o.out, exist_ok=True)
    mp = os.path.join(o.out, 'meta.json')
    meta = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    for f in o.files:
        name = o.name or next((n for n in NAMES if n in os.path.basename(f).lower()), None)
        if not name: print(f'건너뜀: {f} (파일 이름에 이름표가 없습니다. --name으로 주세요)'); continue
        if name not in NAMES: sys.exit(f'모르는 이름: {name}')
        k = kind(name); im = Image.open(f); im.load()
        if k == 'side': im = crop_ratio(unmark(im), 16, 9)
        elif k == 'vert': im = crop_ratio(unmark(im), 2, 3)
        else: im = trim(remove_bg(unmark_rgba(im.convert('RGBA')), holes=name in HOLES))
        frames = None
        if k == 'strip': frames, im = split_strip(im)
        big, small = SIZE[k]
        a, b = fit(im, big), fit(im, small)
        a.save(os.path.join(o.out, name + '.webp'), 'WEBP', quality=o.quality, method=4)
        b.save(os.path.join(o.out, name + '-s.webp'), 'WEBP', quality=o.quality - 6, method=4)
        m = meta.get(name, {}); m.update({'w': a.size[0], 'h': a.size[1]})
        if k == 'hero' and 'face' not in m: m['face'] = face_box(a)
        if frames: m['frames'] = frames
        if k == 'face': m['face'] = [0.5, 0.42, 0.62]
        meta[name] = m
        kb = lambda p: round(os.path.getsize(os.path.join(o.out, p)) / 1024)
        print(f'{name}: {a.size[0]}x{a.size[1]} {kb(name + ".webp")}KB, 작은 판 {b.size[0]}x{b.size[1]} {kb(name + "-s.webp")}KB')
    json.dump(meta, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)


if __name__ == '__main__':
    main()
