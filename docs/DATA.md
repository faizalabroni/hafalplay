# Data Qur'an & audio

## Format `quran-data.js`

Satu file, satu variabel global. 2,4 MB (terkompresi ± 700 KB).

```js
window.QURAN = {
  "surahs": [
    {
      "no": 1,
      "ar": "الفاتحة",
      "latin": "Al-Fatihah",
      "arti": "Pembukaan",
      "juz": [1],
      "ayat": [
        ["بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ", "Dengan nama Allah Yang Maha Pengasih, Maha Penyayang"],
        ["الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", "Segala puji bagi Allah, Tuhan seluruh alam"],
        …
      ]
    }
  ],
  "totalAyah": 6236,
  "totalSurah": 114
};
```

- `ayat[i]` = `[teks Arab, terjemahan Indonesia]`, urut sesuai mushaf.
- `juz` = daftar juz yang dilalui surah itu (mis. Al-Baqarah `[1,2,3]`).
- Dipopulerkan sebagai `window.QURAN`, dimuat lewat `<script src="/quran-data.js">`
  (bukan `fetch`) supaya jalan di `file://` maupun HTTPS tanpa CORS.

## Sumber

| Bagian | Sumber |
|---|---|
| Teks Arab Utsmani | npm `quran-json@3.1.2` → `dist/quran_id.json` |
| Terjemahan Indonesia | paket yang sama — terjemahan Kementerian Agama RI |
| Pembagian juz | `https://api.alquran.cloud/v1/meta` → `data.juzs.references` |

Lisensi kode HafalPlay adalah MIT, tetapi **isi teks/terjemahan mengikuti sumber
masing-masing**. Sebelum penggunaan komersial, periksa ketentuan terjemahan
Kemenag dan data `quran-json`. Sertakan atribusi di halaman/README.

## Membangun ulang

```bash
npm run data      # = python3 scripts/build-data.py
npm run validate
```

Script mengunduh sumber, lalu menulis ulang `quran-data.js` di root.
Butuh koneksi internet dan Python 3 (stdlib saja).

**Jangan edit `quran-data.js` manual.** Perbaikan teks harus lewat sumber atau
script; sertakan rujukan di PR.

### Rumus juz

`build-data.py` menandai sebuah ayat masuk juz *n* bila ayat itu berada pada/sesudah
titik awal juz *n* (dan sebelum titik awal juz berikutnya). Daftar titik awal
berasal dari API. Hasilnya: setiap surah punya array `juz` berurutan, dipakai
untuk filter di halaman depan.

## Validasi

`npm run validate` memeriksa:

- 114 surah, urutan `no` 1..114
- total 6.236 ayat; `totalAyah`/`totalSurah` cocok
- setiap ayat = `[arab, indonesia]` tidak kosong
- juz 1..30 semuanya terpakai

CI menjalankan pemeriksaan yang sama di setiap push/PR.

## Audio murottal

### Skema URL

```js
base + (surah.start + ayahIndex) + '.mp3'
```

`surah.start` adalah nomor ayat global (1-based). Al-Fatihah ayat 1 = `1`,
An-Nas ayat 6 = `6236`, Al-Ikhlas ayat 1 = `6222`.

Contoh:

```
https://cdn.islamic.network/quran/audio/128/ar.alafasy/6222.mp3
https://cdn.islamic.network/quran/audio/64/ar.husary/6236.mp3
https://cdn.islamic.network/quran/audio/192/ar.abdulbasitmurattal/1.mp3
```

Qari bawaan:

| Kunci | Nama | Basis |
|---|---|---|
| `alafasy` | Mishary Alafasy | `…/128/ar.alafasy/` |
| `husary` | Mahmoud Al-Husary | `…/64/ar.husary/` |
| `abdulbasit` | Abdul Basit | `…/192/ar.abdulbasitmurattal/` |

Menambah qari = tambah entri di `RECITERS` (`app.js`) dan daftarkan host-nya di
CSP `media-src`/`connect-src` (`_headers` dan `deploy/nginx.conf`).

### Kenapa bukan dari YouTube

Mengunduh audio dari YouTube lalu di-host ulang melanggar hak cipta qari/uploader
dan melanggar Ketentuan Layanan YouTube. Jangan lakukan itu di proyek ini.

### Hosting audio sendiri (opsional)

Kalau tidak ingin bergantung pada CDN:

```bash
python3 scripts/download-audio.py --juz 30            # 564 ayat ≈ 28 MB
python3 scripts/download-audio.py --all --reciter husary
```

File disimpan sebagai `audio/<nomor-ayat-global>.mp3` (mis. `audio/6222.mp3`).
Lalu di `RECITERS`:

```js
alafasy: { …, base: 'audio/' }
```

- Jangan lupa tambahkan `audio/` ke daftar file yang di-deploy (script build) dan
  pastikan CSP `media-src` mengizinkan `'self'` (sudah).
- Skrip ini mengambil dari CDN yang sama. **Cek izin rekaman** sebelum
  mendistribusikan ulang, terutama untuk produk berbayar.
- Kapasitas: 564 ayat Juz 30 ± 28 MB; seluruh 6.236 ayat ± 300 MB.
- Service worker tetap akan cache 400 ayat terakhir yang diputar.

## Mengubah terjemahan

Saat ini hanya ada satu terjemahan per ayat. Kalau ingin menambah pilihan
bahasa/terjemahan:

1. Tambahkan field di format data (mis. `ayat[i][2]`) — ini perubahan format,
   diskusikan dulu di issue.
2. Perbarui `scripts/build-data.py`, `docs/ARCHITECTURE.md`, dan `app.js`.
3. Naikkan `VERSION` di `sw.js` (data berubah → cache harus diganti).

## Catatan kehati-hatian

- Teks memakai ejaan Utsmani; mohon dicek dengan mushaf sebelum dipakai mengajar.
- Jangan mengubah jumlah/urutan ayat.
- PR yang menyentuh data ditinjau manual.
