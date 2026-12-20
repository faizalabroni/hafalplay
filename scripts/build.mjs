#!/usr/bin/env node
// Salin file yang perlu di-deploy ke folder dist/ (tanpa dependensi).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const FILES = [
  'index.html', '404.html', 'app.js', 'style.css', 'quran-data.js', 'sw.js',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png', 'og-image.png',
  'robots.txt', 'sitemap.xml', '_headers'
];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

let bytes = 0;
for (const f of FILES) {
  const src = path.join(root, f);
  if (!fs.existsSync(src)) {
    console.error(`✗ file wajib tidak ada: ${f}`);
    process.exit(1);
  }
  fs.copyFileSync(src, path.join(dist, f));
  bytes += fs.statSync(src).size;
}
console.log(`✓ dist/ siap: ${FILES.length} file, ${(bytes / 1048576).toFixed(2)} MB`);
