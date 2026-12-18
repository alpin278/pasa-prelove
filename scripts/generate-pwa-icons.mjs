// Membuat ikon PWA dari logo yang sudah ada di src/app/icon.svg.
// Jalankan ulang bila logo berubah: node scripts/generate-pwa-icons.mjs
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const logoPath = path.join(root, "src", "app", "icon.svg");
const outDir = path.join(root, "public", "icons");
await mkdir(outDir, { recursive: true });

// Ikon biasa, logo apa adanya.
for (const size of [192, 512]) {
  await sharp(logoPath, { density: 300 })
    .resize(size, size)
    .png()
    .toFile(path.join(outDir, `icon-${size}.png`));
}

// Apple touch icon, iOS membulatkan sudutnya sendiri.
await sharp(logoPath, { density: 300 })
  .resize(180, 180)
  .png()
  .toFile(path.join(root, "public", "apple-touch-icon.png"));

// Maskable, latar teal penuh tanpa sudut membulat dan logo di zona aman
// tengah sekitar 80 persen, supaya tidak kepotong bentuk ikon Android.
const maskableBg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
     <defs>
       <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
         <stop offset="0%" stop-color="#6ECCCC" />
         <stop offset="100%" stop-color="#3AA3AE" />
       </linearGradient>
     </defs>
     <rect width="512" height="512" fill="url(#g)" />
   </svg>`,
);
const logoInner = await sharp(logoPath, { density: 300 })
  .resize(410, 410)
  .png()
  .toBuffer();
await sharp(maskableBg)
  .composite([{ input: logoInner, left: 51, top: 51 }])
  .png()
  .toFile(path.join(outDir, "maskable-512.png"));

console.log("Ikon PWA selesai dibuat di public/icons");
