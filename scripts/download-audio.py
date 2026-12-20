#!/usr/bin/env python3
"""
Unduh audio murottal per ayat, supaya bisa di-host sendiri.

Sumber: CDN publik Islamic Network (https://cdn.islamic.network/quran/audio/...).
Tidak mengambil dari YouTube. Sebelum memakai untuk produk berbayar, cek dulu
ketentuan/izin qari & sumber audionya.

Contoh:
    python3 scripts/download-audio.py --juz 30
    python3 scripts/download-audio.py --surah 78-114 --reciter husary
    python3 scripts/download-audio.py --surah 1 --surah 112-114
    python3 scripts/download-audio.py --all --out audio

Hasil: audio/<nomor-ayat-global>.mp3  (contoh: audio/6222.mp3 = Al-Ikhlas 1)

Setelah selesai, di app.js ubah:
    base: 'https://cdn.islamic.network/...'  ->  base: 'audio/'
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(HERE, "..", "quran-data.js")

RECITERS = {
    "alafasy": "https://cdn.islamic.network/quran/audio/128/ar.alafasy/",
    "husary": "https://cdn.islamic.network/quran/audio/64/ar.husary/",
    "abdulbasit": "https://cdn.islamic.network/quran/audio/192/ar.abdulbasitmurattal/",
}

UA = {"User-Agent": "HafalPlay-Downloader/1.0"}


def load_surahs():
    with open(DATA_FILE, encoding="utf-8") as f:
        raw = f.read()
    body = raw[raw.index("=") + 1:].strip().rstrip(";")
    return json.loads(body)["surahs"]


def parse_ranges(values):
    """['78-114', '1'] -> set nomor surah"""
    out = set()
    for v in values:
        if "-" in v:
            a, b = v.split("-", 1)
            out.update(range(int(a), int(b) + 1))
        else:
            out.add(int(v))
    return out


def main():
    ap = argparse.ArgumentParser(description="Unduh murottal per ayat untuk hosting sendiri")
    ap.add_argument("--reciter", default="alafasy", choices=sorted(RECITERS))
    ap.add_argument("--juz", type=int, help="hanya juz tertentu, contoh: 30")
    ap.add_argument("--surah", action="append", default=[], help="rentang surah, contoh: 78-114")
    ap.add_argument("--all", action="store_true", help="semua 114 surah")
    ap.add_argument("--out", default="audio", help="folder output (default: audio)")
    ap.add_argument("--delay", type=float, default=0.12, help="jeda antar unduhan (detik)")
    args = ap.parse_args()

    surahs = load_surahs()

    wanted = None
    if args.all:
        wanted = {s["no"] for s in surahs}
    elif args.surah:
        wanted = parse_ranges(args.surah)
    elif args.juz:
        wanted = {s["no"] for s in surahs if args.juz in s.get("juz", [])}

    if not wanted:
        ap.error("pilih --all, --juz N, atau --surah 78-114")

    outdir = os.path.join(os.getcwd(), args.out)
    os.makedirs(outdir, exist_ok=True)
    base = RECITERS[args.reciter]

    # nomor ayat global, sama seperti yang dipakai app.js
    n = 1
    tasks = []
    for s in surahs:
        for i in range(len(s["ayat"])):
            if s["no"] in wanted:
                tasks.append(n)
            n += 1

    print(f"{len(tasks)} ayat · qari: {args.reciter} · folder: {outdir}")
    ok = skipped = failed = 0

    for idx, num in enumerate(tasks, 1):
        dest = os.path.join(outdir, f"{num}.mp3")
        if os.path.exists(dest) and os.path.getsize(dest) > 1000:
            skipped += 1
            continue

        url = f"{base}{num}.mp3"
        for attempt in range(3):
            try:
                req = urllib.request.Request(url, headers=UA)
                with urllib.request.urlopen(req, timeout=30) as res, open(dest, "wb") as f:
                    f.write(res.read())
                ok += 1
                break
            except (urllib.error.URLError, TimeoutError) as e:
                if attempt == 2:
                    failed += 1
                    print(f"  gagal {num}: {e}")
                else:
                    time.sleep(1.5)
        if idx % 25 == 0:
            print(f"  {idx}/{len(tasks)} …")
        time.sleep(args.delay)

    size = sum(os.path.getsize(os.path.join(outdir, f)) for f in os.listdir(outdir) if f.endswith(".mp3"))
    print(f"selesai: {ok} diunduh, {skipped} dilewati, {failed} gagal · total {size / 1e6:.1f} MB")
    print("Jangan lupa ubah base URL di app.js ke 'audio/' supaya memakai file lokal.")


if __name__ == "__main__":
    main()
