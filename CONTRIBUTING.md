# Panduan Kontribusi

Terima kasih sudah mau ikut bangun HafalPlay. Proyek ini sengaja kecil dan
sederhana: **vanilla HTML/CSS/JS, tanpa dependensi, tanpa build step**. Jadi
kontribusi tidak perlu tooling berat.

## Sebelum mulai

- Baca [README](README.md) dan [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) sekilas.
- Cari dulu issue/PR yang sudah ada supaya tidak mengerjakan hal yang sama.
- Untuk perubahan besar (fitur baru, ubah format data), buka **issue** dulu dan
  diskusikan pendekatannya sebelum menulis kode.

## Setup

Butuh **Node.js 18+** untuk script bantu. Tidak ada `npm install` — proyek ini
tidak punya dependensi.

```bash
git clone https://github.com/faizalabroni/hafalplay.git
cd hafalplay
npm run dev        # http://localhost:4173
```

Lalu buka di browser. Setiap kali `app.js` / `style.css` / `index.html` diubah,
cukup refresh.

```bash
npm run validate   # cek data Qur'an (juga dijalankan CI)
npm run build      # susun dist/ untuk deploy
npm run data       # bangkitkan ulang quran-data.js (butuh internet + Python 3)
```

## Yang bisa dikontribusikan

| Jenis | Contoh |
|---|---|
| 🐞 Bug | tampilan rusak di layar kecil, progres tidak tersimpan, audio gagal |
| ✨ Fitur | mode latihan mendengar, unduh audio per surah, statistik orang tua |
| 📖 Data | koreksi teks/terjemahan, perbaikan pembagian juz (lihat aturan di bawah) |
| 🎧 Audio | menambah qari baru yang sumbernya jelas & boleh dipakai |
| ♿ Aksesibilitas | kontras, ukuran tap target, label tombol, navigasi keyboard |
| 🌐 Bahasa | dukungan i18n (belum ada — kontribusi besar yang bagus) |
| 📚 Dokumentasi | memperbaiki tulisan, menambah contoh, terjemahan README |

## Aturan penting untuk data Qur'an

`quran-data.js` adalah **hasil bangkitkan** dan berisi 6.236 ayat. Satu karakter
berpengaruh, jadi:

- **Jangan edit `quran-data.js` manual.** Perbaiki sumbernya (atau tambahkan
  koreksi di script) lalu bangkitkan ulang:
  ```bash
  npm run data
  npm run validate
  ```
- Sertakan **sumber** untuk setiap koreksi teks/terjemahan (nama mushaf, kitab
  tafsir, atau tautan). Koreksi tanpa rujukan kemungkinan besar tidak diterima.
- Jangan mengubah jumlah ayat, urutan surah, atau nomor surah tanpa diskusi.
- PR yang menyentuh `quran-data.js` akan ditinjau manual — mohon sabar.
- Untuk mengubah pembagian juz, ubah sumber di `scripts/build-data.py`
  (`juz_of`) — bukan file datanya.

## Pedoman kode

- **Tanpa framework, tanpa dependensi runtime, tanpa build.** Kalau butuh
  pustaka, tanyakan dulu — kemungkinan besar cukup ditulis manual.
- `app.js` ditulis sebagai IIFE (satu namespace), tetap ES2017+ yang didukung
  browser modern. Jangan menambah global baru.
- Gaya: 2 spasi, kutip tunggal, titik koma, `const`/`let`.
- Semua teks UI berbahasa Indonesia, kalimat pendek dan ramah anak.
- Tampilan mobile-first, target tap minimal 44×44 px.
- Jangan menambah `alert()`/`confirm()` selain yang sudah ada (konfirmasi reset).
- Ikon/tombol baru wajib punya `aria-label` atau teks.
- Format teks Arab: `direction: rtl`, font `Amiri Quran` (sudah global di CSS).

### Menambah qari

Tambah entri di `RECITERS` (`app.js`), satu file MP3 per ayat dengan penomoran
ayat global 1–6236:

```js
const RECITERS = {
  // …
  qari_baru: {
    name: 'Nama Qari',
    note: 'jelas, 128 kbps',
    base: 'https://contoh-cdn/quran/audio/128/ar.namaqari/'
  }
};
```

Syarat: sumber audio jelas, boleh dipakai, dan urutan file = nomor ayat global
(lihat [docs/DATA.md](docs/DATA.md)). Tambahkan juga ke daftar qari di
`docs/DATA.md`.

### Menambah/mengubah kartu hadiah

Ambang batas ada di `CARD_TIERS` (`app.js`). Perlu diingat total bintang maksimal
adalah 3 × 6.236 = 18.708.

## Commit & PR

Gunakan format **[Conventional Commits](https://www.conventionalcommits.org/)**:

```
feat: tambah mode latihan mendengar
fix: surah Al-Baqarah terpotong di layar kecil
docs: perbaiki cara deploy Cloudflare Pages
refactor: pisahkan mesin audio ke modul sendiri
chore: perbarui versi service worker
```

Alur:

1. Fork repo → buat branch dari `main`: `feat/...`, `fix/...`, `docs/...`.
2. Commit kecil-kecil dan jelas.
3. Jalankan `npm run validate` dan `npm run build` (pastikan sukses).
4. Buka Pull Request ke `main`, isi template yang tersedia.
5. Jika ada perubahan UI, **sertakan screenshot** sebelum/sesudah (HP dan desktop).

### Checklist sebelum PR

- [ ] `npm run validate` lolos
- [ ] `npm run build` lolos
- [ ] Sudah coba di layar kecil (mis. 360–430 px) dan desktop
- [ ] Progres tersimpan setelah refresh
- [ ] Tidak ada error di console browser
- [ ] Service worker di-bump (`VERSION` di `sw.js`) **jika** aset yang di-cache berubah
- [ ] Teks/terjemahan Qur'an disertai rujukan
- [ ] Screenshot dilampirkan untuk perubahan tampilan

## Melapor bug

Sertakan:

- perangkat & browser (mis. Samsung A54 / Chrome 130, iPhone 13 / Safari)
- langkah untuk mengulang
- yang diharapkan vs yang terjadi
- screenshot / rekaman layar kalau ada
- apakah muncul di mode incognito (menghindari cache lama)

## Kode etik

Berlaku akrab dan saling menghormati. Tidak ada toleransi untuk pelecehan,
ujaran kebencian, atau konten yang merendahkan. Karena proyek ini menyangkut
Al-Qur'an, jaga adab dalam berdiskusi — kritik ke kode, bukan ke orang.

## Lisensi kontribusi

Dengan mengirim PR, kamu setuju kontribusimu dirilis di bawah [MIT License](LICENSE)
untuk kode, dan mengikuti ketentuan sumber untuk data Qur'an/terjemahan/audio.
