# Arsitektur

HafalPlay adalah **satu halaman statis** (SPA tanpa router) dengan vanilla JS.
Tidak ada backend, tidak ada build step, tidak ada dependensi saat runtime.

```
Browser
 ├─ index.html            shell + meta + registrasi SW
 ├─ quran-data.js         2,4 MB data Qur'an (window.QURAN)
 ├─ app.js                semua logika aplikasi (IIFE)
 ├─ style.css             seluruh tampilan
 ├─ sw.js                 service worker (offline + cache audio)
 ├─ manifest.webmanifest  PWA
 └─ CDN islamic.network   audio murottal per ayat (eksternal)
```

## Alur boot

1. `index.html` memuat `quran-data.js` → `window.QURAN` tersedia.
2. `app.js` membangun `SURAHS` (array surah + `ayat` sebagai `{ar, id}`) dan
   `BY_NO` (indeks per nomor surah). Setiap surah diberi `start` = nomor ayat
   global 1–6236 untuk keperluan audio.
3. State profil dibaca dari `localStorage` (`hafalplay.v2`). Kalau belum ada
   profil, layar pertama = pembuatan profil.
4. `render()` menggambar layar sesuai `ui.screen`.

## Layar

State `ui` (mode, level, filter, surah, round) ada di memori; tidak disimpan.

| `ui.screen` | Fungsi | Isi |
|---|---|---|
| `profiles` | `viewProfiles()` | pilih/buat profil (nama + avatar) |
| `home` | `viewHome()` | tab mode, level, filter juz, pencarian, daftar 114 surah |
| `surah` | `viewSurah()` | header surah, tombol lanjut/putar murottal, grid ayat + bintang |
| `play` | `viewPlay()` | mushaf, slot kata, bank kata, pemutar per ayat |
| `rewards` | `viewRewards()` | 12 kartu hadiah berdasarkan total bintang |
| `settings` | `viewSettings()` | suara, qari, autoplay, ganti profil, reset |

Semua aksi UI memakai **satu event delegation** di `.app` lewat atribut
`data-act` (`place`, `undo`, `set-mode`, `audio-surah`, …). Tidak ada listener
per elemen, jadi render ulang murah.

`render()` selalu mengganti seluruh isi `#screen`; untuk layar `play`,
`paint()` hanya mengganti isi `#slots` dan `#bank` supaya posisi gulir tidak
lompat setiap kali kata diletakkan.

## Data

Lihat [DATA.md](DATA.md). Ringkas:

```js
window.QURAN = {
  surahs: [{ no, ar, latin, arti, juz: [..], ayat: [["arab", "terjemahan"], …] }],
  totalAyah: 6236,
  totalSurah: 114
};
```

## Progres & profil

Disimpan di `localStorage` dengan kunci `hafalplay.v2`:

```json
{
  "active": "p…",
  "prefs": { "sound": true, "reciter": "alafasy", "autoPlay": true },
  "profiles": [{
    "id": "p…",
    "name": "Adik",
    "avatar": "🦊",
    "progress": { "112": { "0": 3, "1": 2 } },
    "last": { "no": 112, "i": 1 }
  }]
}
```

- `progress[surahNo][ayahIndex] = bintang` (1–3). Hanya bintang tertinggi yang
  disimpan (tidak pernah turun).
- `last` dipakai kartu "Lanjutkan main".
- Total bintang = jumlah semua nilai bintang. Maksimum 18.708.
- Kartu hadiah (`CARD_TIERS`) dibuka berdasarkan total bintang.

Progres bersifat **per perangkat** — belum ada sinkronisasi antar perangkat.
Ganti/ hapus data browser = progres hilang.

## Mesin permainan

Sumber kata depends on mode:

| Mode | Unit yang disusun | Arah |
|---|---|---|
| `surah` (Tebak Surah) | kata-kata teks Arab | kanan → kiri |
| `arti` (Tebak Arti) | kata-kata terjemahan | kiri → kanan |

`buildRound(surahNo, ayahIdx)`:

1. Ambil unit (`ar.split(/\s+/)` atau `id.split(/\s+/)`).
2. Pecah per `MAX_UNITS = 12` menjadi `parts` ("bagian 1/5" untuk ayat panjang).
3. `ui.round = { parts, part, placed, bank, mistakes, mistakesAll, solved, … }`.
4. `resetPart()` mengacak `bank`; `placed` kosong.

Interaksi (`place`):

- `expected = parts[part][placed.length]`
- Cocok berdasarkan **teks** (`chip.t === expected.t`) — penting karena ada kata
  yang berulang dalam satu ayat; chip identik saling menggantikan.
- Salah → `mistakes++`, chip bergetar, slot bergetar (tidak dihitung permanen).
- Semua benar → bagian selesai; kalau masih ada bagian, lanjut otomatis;
  kalau bagian terakhir → `finishAyah()`.

`finishAyah()`:

- Bintang: 0 salah → 3, ≤2 salah → 2, lebih → 1.
- Simpan `max(lama, baru)` ke `progress`, lalu tampilkan overlay hasil.
- Kalau `prefs.autoPlay`, putar murottal ayat tersebut.

Level 1 hanya menggambar `<span class="ghost">` (bayangan kata) di slot kosong;
level 2 tidak. Tidak ada perbedaan logika penilaian.

## Audio murottal

```js
const RECITERS = {
  alafasy:  { base: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/' },
  husary:   { base: '…/64/ar.husary/' },
  abdulbasit: { base: '…/192/ar.abdulbasitmurattal/' }
};
```

- URL = `base + (surah.start + ayahIndex) + '.mp3'` (nomor ayat global).
- Satu objek `Audio` global. `A = { surahNo, i, playing, queue, qi }`.
- Mode per ayat: `queue = null`.
- Mode satu surah: `queue = [0..n-1]`; saat `ended` lanjut ke `qi+1`, lalu
  `syncAudioUI()` menyorot ayat dan menggulir ke sana.
- `stopAudio()` melepas `src`; `A.stopping` mencegah event `error` palsu.
- `playCurrent()` menelan `AbortError`/`NotAllowedError` (normal saat audio
  diganti atau autoplay diblokir), dan menampilkan toast untuk error lain.
- Pemutar muncul di bar bawah (`#playerbar`) pada layar `home`/`surah`; di layar
  `play` kontrolnya ada di tombol speaker header.

### Cache audio

`sw.js` menyimpan file `.mp3` ke cache terpisah `hafalplay-audio-v1`, maksimal
**400 ayat** (yang paling lama dihapus). Artinya ayat yang sudah pernah didengar
bisa diputar ulang saat offline. Audio belum diunduh massal.

Untuk hosting sendiri: `scripts/download-audio.py`, lalu ganti `base` menjadi
`audio/`. Detail di [DATA.md](DATA.md).

## Service worker

| Request | Strategi |
|---|---|
| navigasi (HTML) | network-first, fallback `/index.html` |
| aset same-origin | cache-first, lalu tambah ke cache |
| `*.mp3` | cache audio terpisah (maks 400) |

- Precache: `/`, `index.html`, `style.css`, `app.js`, `quran-data.js`,
  manifest, ikon.
- Nama cache memakai `VERSION` (`hafalplay-v3`). **Selalu naikkan `VERSION`
  saat aset yang di-precache berubah**, supaya pengguna mendapat versi baru.
- `skipWaiting()` + `clients.claim()` membuat SW baru langsung aktif.

## Header & CSP

`_headers` (Cloudflare Pages / Netlify) dan `deploy/nginx.conf` berisi:

- CSP: `default-src 'self'`, font Google, media `cdn.islamic.network`,
  `'unsafe-inline'` untuk script/style inline.
- `Cache-Control`: HTML & `sw.js` no-cache; aset & `quran-data.js` setahun
  `immutable`; PNG immutable.
- `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`,
  `Permissions-Policy`.

Kalau menambah domain eksternal (mis. qari baru), **tambahkan host-nya ke CSP**
`media-src` & `connect-src` di kedua file.

## Build & deploy

Tidak ada kompilasi. `npm run build` hanya menyalin daftar file di
`scripts/build.mjs` ke `dist/`. `dist/` tidak di-commit (lihat `.gitignore`).

## Titik ekstensi yang wajar

- `RECITERS` — qari baru.
- `CARD_TIERS` — ambang kartu hadiah.
- `MAX_UNITS` — panjang maksimum satu bagian.
- `sw.js` `VERSION` — rilis aset.
- `AVATARS` — pilihan avatar.
- Menambah bahasa: kalau nanti ada, teks UI terkumpul di fungsi `view*` dan
  `app.js`; belum ada lapisan i18n.

## Batasan yang diketahui

- Progres hanya lokal (tanpa akun/backend).
- Audio butuh internet pada pemutaran pertama.
- Terjemahan diambil dari sumber statis; belum ada pilihan beberapa terjemahan.
- Tidak ada tes otomatis di browser — `npm run validate` hanya memeriksa data.
