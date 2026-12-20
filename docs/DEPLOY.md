# Deploy ke quran.abroni.id (gratis, tanpa VPS)

Status domain: `abroni.id` sudah aktif dan nameserver-nya **Cloudflare**
(`dina.ns.cloudflare.com`, `theo.ns.cloudflare.com`). Jadi jalur tercepat & gratis
adalah **Cloudflare Pages** — bandwidth tidak dibatasi, HTTPS otomatis.

Yang perlu di-upload cuma isi folder `dist/` (16 file, 2,7 MB). Buat dulu:

```bash
npm run build        # atau: node scripts/build.mjs
```

Folder `dist/` berisi hanya file runtime (tanpa docs, skrip, atau screenshot).

---

## Opsi 1 — Cloudflare Pages ⭐ (rekomendasi)

1. Buka [dash.cloudflare.com](https://dash.cloudflare.com) → login.
2. Menu kiri: **Workers & Pages** → **Create** → tab **Pages** → **Upload assets**.
3. Nama project: misal `quran` (nanti dapat `quran.pages.dev`).
4. **Upload isi folder `dist/`** (drag semua file di dalamnya, atau zip dulu).
   Bisa juga lewat CLI: `wrangler pages deploy dist --project-name=quran`.
5. Klik **Deploy site** → tunggu ± 10 detik → situs live di `https://quran.pages.dev`.
6. Masuk tab **Custom domains** → **Set up a custom domain** → isi `quran.abroni.id`
   → **Continue** → **Activate domain**.
   Karena zona `abroni.id` ada di akun Cloudflare yang sama, record `CNAME quran`
   dibuat otomatis. Status berubah jadi **Active** (biasanya < 1 menit).
7. Buka `https://quran.abroni.id` — selesai.

Batas paket gratis Cloudflare Pages: bandwidth & request **tidak dibatasi**, 500 deploy
per bulan, maksimal 20.000 file, 25 MB per file. Aplikasi ini jauh di bawah itu.
Cloudflare juga otomatis Brotli, jadi `quran-data.js` 2,4 MB terkirim ± 700 KB.

**Update berikutnya:** ulangi langkah 2–5 (bisa buat deployment baru), atau lewat CLI:

```bash
npm i -g wrangler
wrangler pages deploy dist --project-name=quran
```

## Opsi 2 — Netlify Drop (tanpa Git, 2 menit)

1. Buka [app.netlify.com/drop](https://app.netlify.com/drop) → tarik folder `dist/`.
2. Dapat URL `https://<random>.netlify.app`.
3. **Domain settings** → **Add a domain** → `quran.abroni.id`.
4. Di Cloudflare DNS, tambah record:

   | Type  | Name  | Target          | Proxy    |
   |-------|-------|-----------------|----------|
   | CNAME | quran | `<site>.netlify.app` | DNS only (awan abu-abu) |

5. Tunggu sertifikat Netlify terbit (beberapa menit). File `_headers` ikut terpakai.

Paket gratis Netlify: ± 100 GB bandwidth/bulan — lebih dari cukup karena audio
diambil dari CDN, bukan dari hosting kamu.

## Opsi 3 — GitHub Pages (gratis, butuh repo)

1. Buat repo, upload isi `dist/` (atau pakai repo ini + workflow Pages).
2. **Settings → Pages → Deploy from a branch → main / (root)**.
3. Tambah file `CNAME` berisi `quran.abroni.id` di root repo.
4. Di Cloudflare DNS: `CNAME quran → <username>.github.io` (DNS only).
5. Aktifkan **Enforce HTTPS** di Settings → Pages.

Catatan: GitHub Pages mengabaikan `_headers`, jadi CSP/cache header tidak aktif —
aplikasi tetap jalan normal, hanya tanpa header keamanan itu.

## Opsi 4 — VPS + nginx (kalau nanti punya server)

Ada di `deploy/nginx.conf`. Tidak diperlukan sekarang.

---

## Checklist setelah live

Buka `https://quran.abroni.id` di HP:

- [ ] Halaman terbuka, daftar 114 surah muncul
- [ ] Pilih surah → main → bintang muncul
- [ ] Tombol 🔊 memutar murottal
- [ ] "Putar murottal" berjalan ayat demi ayat
- [ ] Menu browser → **Tambahkan ke layar utama** tersedia
- [ ] Matikan internet → buka lagi → aplikasi masih terbuka
- [ ] Kirim link ke WhatsApp → preview judul + gambar muncul

Cek dari terminal:

```bash
curl -sI https://quran.abroni.id/ | grep -iE 'HTTP/|content-security|cache-control'
curl -sI https://quran.abroni.id/quran-data.js | grep -iE 'content-encoding|content-length'
curl -s https://quran.abroni.id/manifest.webmanifest | head -5
```

Kalau `content-encoding: br` atau `gzip` muncul, kompresi aktif.

---

## Update konten di kemudian hari

Service worker menyimpan aset. Supaya pengguna dapat versi baru:

1. Naikkan `VERSION` di `sw.js` (mis. `v3` → `v4`).
2. Upload ulang `dist/`.
3. Halaman memakai network-first, jadi HTML selalu segar; aset lama otomatis diganti
   saat service worker baru aktif.

---

## Catatan

- **HTTPS wajib** untuk service worker & install PWA — semua opsi di atas sudah otomatis.
- Audio murottal berasal dari `cdn.islamic.network`, **bukan** dari hosting kamu, jadi
  kuota hosting tetap kecil. Kalau mau self-host, jalankan `scripts/download-audio.py`
  lalu ubah `base` di `RECITERS` (`app.js`) jadi `audio/` — dan pastikan folder itu
  ikut di-deploy.
- Belum ada halaman jualan di paket ini. Kalau mau dijual, arahkan pembeli ke halaman
  checkout terpisah lalu beri akses ke `quran.abroni.id`.
