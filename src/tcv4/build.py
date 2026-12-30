#!/usr/bin/env python3
"""砥柱 DiZhu 單一建置腳本。

從唯讀母版 profile-cross-section/index.html 與 tcv4/ 內各模組原始碼，一次編譯出最新的單檔 HTML，
不需要任何舊版 HTML，也沒有寫死的絕對路徑。

  python3 src/tcv4/build.py                      # 輸出 dist/index.html（repo 根目錄下）
  python3 src/tcv4/build.py -o 某處/DiZhu.html   # 指定輸出
  python3 src/tcv4/build.py --check index.html   # 建置後與指定檔逐位元組比對，不同就回傳 1
  python3 src/tcv4/build.py --upto 110           # 只建到 v11.0（除錯用）

流程：
  1. patch.py：母版＋約 100 個模組（串接順序寫在 patch.py），得到 v10.2/v10.3 基底
  2. v103hand.json：v10.3 當時直接改在成品上的 41 處，依序套用 → 等於 v10.3 交付檔
  3. steps/s104.py …：每一版的注入與字串替換（由舊 build1xx.py 轉來，內容不變）

新版本：寫 vXXXmod.js（或其他模組），在 steps/ 加 sXXX.py（def apply(h): … return h），
再把版本號加到下面的 CHAIN。不要再讀前一版的 HTML。
"""
import argparse, importlib.util, json, os, runpy, sys, time

TC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(TC))   # repo 根目錄（src/ 的上一層）

# 最新版本鏈。v10.7、v10.8 已被 v10.9 取代（s109 直接接在 v10.6 之後，含 v107mod＋v109mod），所以不在鏈上。
CHAIN = ['104', '105', '106', '109', '110', '111', '112', '113', '114', '115', '116', '117', '118', '119', '120', '121', '122', '123', '124', '125', '126', '127', '128', '129', '130', '131', '132', '133', '134', '135', '136', '137', '138', '139', '140', '141', '142', '143', '144', '145', '146', '147']


def log(msg):
    print(msg, file=sys.stderr)


def stage_patch():
    g = runpy.run_path(os.path.join(TC, 'patch.py'), run_name='dizhu_patch')
    return g['src']


def stage_v103(h):
    data = json.load(open(os.path.join(TC, 'v103hand.json'), encoding='utf8'))
    for k, (old, new) in enumerate(data['edits']):
        c = h.count(old)
        if c != 1:
            sys.exit(f'v103hand 第 {k} 筆出現 {c} 次（應為 1）：{old[:80]!r}')
        h = h.replace(old, new)
    return h


def load_step(v):
    p = os.path.join(TC, 'steps', f's{v}.py')
    spec = importlib.util.spec_from_file_location(f'dizhu_step_{v}', p)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def build(upto=None):
    t = time.time()
    h = stage_patch(); log(f'patch.py      {len(h):>9,} 字元')
    h = stage_v103(h); log(f'v103hand      {len(h):>9,} 字元')
    for v in CHAIN:
        h = load_step(v).apply(h); log(f'step s{v}     {len(h):>9,} 字元')
        if upto and v == upto:
            break
    log(f'完成 {time.time() - t:.1f} 秒')
    return h


def main():
    ap = argparse.ArgumentParser(description='砥柱 DiZhu 建置')
    ap.add_argument('-o', '--out', default=os.path.join(ROOT, 'dist', 'index.html'))
    ap.add_argument('--check', metavar='FILE', help='建置後與此檔逐位元組比對')
    ap.add_argument('--upto', choices=CHAIN, help='只建到某一步（除錯用）')
    a = ap.parse_args()
    h = build(a.upto)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'w', encoding='utf8', newline='') as f:
        f.write(h)
    log(f'寫出 {a.out}')
    if a.check:
        same = open(a.out, 'rb').read() == open(a.check, 'rb').read()
        log('比對：完全相同' if same else f'比對：與 {a.check} 不同')
        sys.exit(0 if same else 1)


if __name__ == '__main__':
    main()
