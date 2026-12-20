# HafalPlay

Aplikasi belajar Al-Qur'an untuk anak: susun kata ayat, tebak arti, sambil mendengar murottal.

Aplikasi web statis (PWA). Bisa dibuka di HP, tablet, atau laptop, dan tetap jalan tanpa internet setelah sekali dibuka. Tidak butuh backend, framework, atau build step.

[![CI](https://github.com/faizalabroni/hafalplay/actions/workflows/ci.yml/badge.svg)](https://github.com/faizalabroni/hafalplay/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-5B3FA8.svg)](LICENSE)
[![Surah](https://img.shields.io/badge/Qur'an-114%20surah%20%C2%B7%206.236%20ayat-3E9B4F.svg)](#data--atribusi)

| Beranda | Main | Murottal | Hadiah |
|---|---|---|---|
| ![Beranda](docs/screenshots/home.png) | ![Main](docs/screenshots/main.png) | ![Murottal](docs/screenshots/player.png) | ![Hadiah](docs/screenshots/hadiah.png) |

## Fitur

### Permainan

Tebak Surah mengacak kata-kata Arab dan meminta anak menyusunnya sampai ayatnya utuh, dari kanan ke kiri. Tebak Arti menampilkan ayat Arab lalu meminta anak menyusun arti perkata di bawahnya.

Ada dua level bantuan: level 1 menampilkan bayangan kata, level 2 kosong. Ayat panjang dipecah otomatis per 12 kata ("bagian 1/5") supaya tetap bisa dimainkan. Setiap ayat memberi bintang 3, 2, atau 1 sesuai jumlah kesalahan, dengan animasi dan efek suara yang bisa dimatikan.

### Murottal

Tombol 🔊 di layar main memutar ayat yang sedang dikerjakan. Kalau diatur, murottal juga diputar otomatis setelah satu ayat selesai. Di halaman surah ada tombol "Putar murottal" untuk memutar surah penuh ayat demi ayat; ayat yang berbunyi ikut tersorot dan layar menggulir ke sana.

Tersedia tiga qari: Mishary Alafasy, Mahmoud Al-Husary, Abdul Basit. Ayat yang sudah didengar di-cache sehingga bisa diputar ulang saat offline.

### Isi dan progres

30 juz lengkap: 114 surah, 6.236 ayat, teks Utsmani dan terjemahan Indonesia. Ada filter juz dan pencarian surah. Tiap anak bisa punya profil sendiri dengan avatar, bintang, progres per ayat, dan tombol "lanjutkan main". Total 12 kartu hadiah terbuka sesuai jumlah bintang. Progres disimpan di perangkat lewat `localStorage`.

### PWA

Bisa ditambahkan ke layar utama. Manifest, ikon, dan service worker sudah ada; halaman dan data ikut di-cache untuk offline.

## Coba cepat

```bash
git clone https://github.com/faizalabroni/hafalplay.git
cd hafalplay
npm run dev          # butuh Node.js 18+ (tanpa install dependensi)
```

Buka **http://localhost:4173**.

Alternatif tanpa Node:

```bash
python3 -m http.server 4173
# buka http://localhost:4173
```

> Jangan buka `index.html` langsung dari `file://`. Service worker, ikon, dan audio
> hanya jalan kalau halaman dibuka lewat server lokal.

### Install sebagai aplikasi

- **Android / Chrome:** menu ⋮ → *Tambahkan ke layar utama*.
- **iPhone / Safari:** Share → *Add to Home Screen*.
- **Desktop Chrome/Edge:** ikon install di kanan address bar.

Service worker dan mode offline butuh HTTPS (atau `localhost`).

## Deploy

Isinya file statis. Yang perlu di-upload hanya isi folder `dist/`:

```bash
npm run build        # membuat dist/ (16 file, ± 2,7 MB)
```

- **Cloudflare Pages**: upload `dist/`, lalu pasang custom domain.
- **Netlify / Vercel / GitHub Pages**: drag & drop `dist/`.
- **VPS + nginx**: contoh konfigurasi di [`deploy/nginx.conf`](deploy/nginx.conf).

Langkah lengkap (DNS, header, CSP, checklist setelah live) ada di
[`docs/DEPLOY.md`](docs/DEPLOY.md).

## Cara kerja

Tidak ada React/Vue maupun bundler. Semuanya ada di file berikut:

| File | Peran |
|---|---|
| `index.html` | Shell + meta/SEO + registrasi service worker |
| `app.js` | Seluruh logika: layar, permainan, audio, progres |
| `style.css` | Tampilan (mobile-first) |
| `quran-data.js` | 114 surah · 6.236 ayat (`window.QURAN`); **dibangkitkan**, jangan diedit manual |
| `sw.js` | Service worker: offline + cache audio |
| `manifest.webmanifest` | Identitas PWA |

Struktur, alur layar, skema `localStorage`, dan mesin audio dijelaskan di
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Format data & sumbernya di
[`docs/DATA.md`](docs/DATA.md).

```bash
npm run dev        # server lokal
npm run validate   # cek integritas quran-data.js (dipakai CI)
npm run build      # susun folder dist/ untuk deploy
npm run data       # bangkitkan ulang quran-data.js (butuh internet + Python)
```

## Kontribusi

Laporan bug, ide fitur, koreksi data, terjemahan, atau qari baru semuanya diterima.
Baca **[CONTRIBUTING.md](CONTRIBUTING.md)** dulu; aturan data Qur'an, cara tes, dan
format commit ada di sana.

1. Fork, buat branch (`feat/nama-fitur`).
2. Jalankan `npm run dev` dan `npm run validate`.
3. Buka PR dengan checklist di template.

## Data & atribusi

- Teks Arab Utsmani dan terjemahan Indonesia: paket npm
  [`quran-json`](https://www.npmjs.com/package/quran-json) v3.1.2
  (`quran_id.json`), terjemahan Kementerian Agama RI.
- Pembagian juz: [`api.alquran.cloud`](https://alquran.cloud/api) (`/v1/meta`).
- Audio murottal: CDN publik [`cdn.islamic.network`](https://cdn.islamic.network),
  diputar per ayat.

Kode HafalPlay berlisensi MIT. Teks Qur'an, terjemahan, dan rekaman audio tetap milik
sumbernya masing-masing dan mengikuti ketentuan penyedianya. Untuk penggunaan
komersial, periksa ulang izin terjemahan dan rekaman audio. Jangan mengunduh audio
dari YouTube untuk di-host ulang; lihat [`docs/DATA.md`](docs/DATA.md) bagian audio.

> Aplikasi ini alat bantu belajar, bukan pengganti guru. Periksa kembali bacaan
> dengan mushaf atau guru ngaji.

## Roadmap

- [ ] Sinkron progres antar perangkat (butuh akun + backend)
- [ ] Mode "latihan mendengar": dengar ayat lalu tebak surahnya
- [ ] Unduh audio per surah dari dalam aplikasi
- [ ] Mode tajwid / murojaah terjadwal
- [ ] Dukungan bahasa (i18n)
- [ ] Halaman orang tua: ringkasan progres per minggu

## Lisensi

[MIT](LICENSE) © 2026 Faizal Abroni. Berlaku untuk kode.
Data Qur'an, terjemahan, dan audio mengikuti ketentuan sumbernya (lihat di atas).
