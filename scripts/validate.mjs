#!/usr/bin/env node
// Cek integritas quran-data.js sebelum commit / di CI.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'quran-data.js');
const raw = fs.readFileSync(file, 'utf8');

const m = raw.match(/window\.QURAN\s*=\s*([\s\S]*);\s*$/);
if (!m) { console.error('✗ quran-data.js: pola window.QURAN = {...}; tidak ditemukan'); process.exit(1); }

let data;
try { data = JSON.parse(m[1]); } catch (e) { console.error('✗ quran-data.js bukan JSON valid:', e.message); process.exit(1); }

const errors = [];
const check = (cond, msg) => { if (!cond) errors.push(msg); };

check(Array.isArray(data.surahs), 'surahs harus array');
const surahs = data.surahs || [];
check(surahs.length === 114, `jumlah surah harus 114, dapat ${surahs.length}`);

let total = 0;
const juzSeen = new Set();
for (let i = 0; i < surahs.length; i++) {
  const s = surahs[i];
  check(s.no === i + 1, `urutan surah salah di indeks ${i}: no=${s.no}`);
  check(typeof s.latin === 'string' && s.latin.length > 0, `surah ${s.no}: latin kosong`);
  check(typeof s.ar === 'string' && s.ar.length > 0, `surah ${s.no}: nama Arab kosong`);
  check(Array.isArray(s.juz) && s.juz.length > 0, `surah ${s.no}: juz kosong`);
  (s.juz || []).forEach(j => juzSeen.add(j));
  check(Array.isArray(s.ayat) && s.ayat.length > 0, `surah ${s.no}: ayat kosong`);
  for (const a of s.ayat || []) {
    check(Array.isArray(a) && a.length === 2, `surah ${s.no}: format ayat harus [arab, indonesia]`);
    check(a[0] && a[0].trim().length > 0, `surah ${s.no}: teks Arab kosong`);
    check(a[1] && a[1].trim().length > 0, `surah ${s.no}: terjemahan kosong`);
    total++;
  }
}

check(total === 6236, `total ayat harus 6236, dapat ${total}`);
check(data.totalAyah === total, `field totalAyah (${data.totalAyah}) tidak cocok dengan hitungan (${total})`);
check(data.totalSurah === surahs.length, `field totalSurah tidak cocok`);
for (let j = 1; j <= 30; j++) check(juzSeen.has(j), `juz ${j} tidak dipakai surah mana pun`);

if (errors.length) {
  console.error(`✗ quran-data.js gagal ${errors.length} cek:`);
  errors.slice(0, 20).forEach(e => console.error('  - ' + e));
  if (errors.length > 20) console.error(`  … dan ${errors.length - 20} lagi`);
  process.exit(1);
}

console.log(`✓ quran-data.js valid — ${surahs.length} surah, ${total} ayat, ${juzSeen.size} juz`);
