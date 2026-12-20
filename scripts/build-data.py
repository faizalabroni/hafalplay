#!/usr/bin/env python3
"""
Bangkitkan quran-data.js dari sumber publik.

Sumber:
  - Teks Arab Utsmani + terjemahan Indonesia: paket npm `quran-json@3.1.2` (quran_id.json)
  - Pembagian juz: API alquran.cloud (/v1/meta)

Jalankan:
    python3 scripts/build-data.py

Butuh koneksi internet. Hasilnya menimpa quran-data.js di root repo.
Periksa lagi teksnya sebelum dirilis — ini data agama, satu huruf penting.
"""

import json
import os
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "quran-data.js")

QURAN_URL = "https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/quran_id.json"
META_URL = "https://api.alquran.cloud/v1/meta"
UA = {"User-Agent": "HafalPlay-DataBuilder/1.0"}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


def main():
    print("Mengunduh teks Qur'an …")
    src = get(QURAN_URL)
    print("Mengunduh pembagian juz …")
    meta = get(META_URL)["data"]
    starts = meta["juzs"]["references"]  # 30 titik awal juz: [{surah, ayah}]

    def juz_of(s, a):
        idx = 1
        for i, r in enumerate(starts, start=1):
            if (r["surah"], r["ayah"]) <= (s, a):
                idx = i
            else:
                break
        return idx

    out = {"surahs": []}
    total = 0
    for s in src:
        no = s["id"]
        juzs, ayat = [], []
        for v in s["verses"]:
            j = juz_of(no, v["id"])
            if j not in juzs:
                juzs.append(j)
            ayat.append([v["text"].strip(), v["translation"].strip()])
            total += 1
        out["surahs"].append({
            "no": no,
            "ar": s["name"],
            "latin": s["transliteration"],
            "arti": s["translation"],
            "juz": juzs,
            "ayat": ayat,
        })

    out["totalAyah"] = total
    out["totalSurah"] = len(out["surahs"])

    header = (
        "/* Data Al-Qur'an 30 Juz — teks Utsmani + terjemahan Indonesia.\n"
        "   Struktur: { no, ar, latin, arti, juz[], ayat: [[arab, indonesia], ...] }.\n"
        "   Dibangkitkan oleh scripts/build-data.py; jangan diedit manual. */\n"
    )
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(header + "window.QURAN=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")

    print(f"✓ quran-data.js: {len(out['surahs'])} surah, {total} ayat, {os.path.getsize(OUT)/1e6:.2f} MB")

    if total != 6236:
        print(f"⚠ total ayat {total}, seharusnya 6236 — periksa sumbernya!", file=sys.stderr)


if __name__ == "__main__":
    main()
