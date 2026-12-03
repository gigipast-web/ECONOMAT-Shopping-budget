import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const publicDir = path.resolve(process.cwd(), 'public');
const screenshotsDir = path.join(publicDir, 'screenshots');

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

// 1. Create master SVG logo (for browser tab and high-res vector rendering)
const masterSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#059669" />
      <stop offset="100%" stop-color="#047857" />
    </linearGradient>
    <linearGradient id="bagGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="100%" stop-color="#f0fdf4" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#064e3b" flood-opacity="0.35" />
    </filter>
  </defs>

  <!-- Background rounded rect -->
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)" />

  <!-- Background Subtle Grid / Shopping Lines -->
  <circle cx="256" cy="256" r="210" fill="none" stroke="#10b981" stroke-width="2" stroke-opacity="0.3" stroke-dasharray="8 8" />

  <!-- Main Shopping Bag / Economat Symbol with shadow -->
  <g filter="url(#shadow)" transform="translate(0, 10)">
    <!-- Bag handles -->
    <path d="M196 170 C196 110, 316 110, 316 170" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round" />
    
    <!-- Bag body -->
    <path d="M140 180 L372 180 L350 400 C348 412, 338 420, 326 420 L186 420 C174 420, 164 412, 162 400 Z" fill="url(#bagGrad)" />
    
    <!-- Spark / Trend / Waze route line inside bag -->
    <path d="M185 340 L235 285 L280 315 L325 240" fill="none" stroke="#059669" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" />
    <polygon points="325,240 338,258 312,258" fill="#059669" transform="rotate(40 325 240)" />

    <!-- Euro / Savings Coin / Star Badge -->
    <g transform="translate(330, 200)">
      <circle cx="0" cy="0" r="46" fill="url(#accentGrad)" stroke="#ffffff" stroke-width="6" />
      <text x="0" y="16" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="44" fill="#78350f" text-anchor="middle">€</text>
    </g>

    <!-- Eco Leaf -->
    <path d="M165 230 C165 200, 195 200, 205 210 C205 235, 180 245, 165 230 Z" fill="#10b981" />
  </g>
</svg>`;

// Write master icon.svg
fs.writeFileSync(path.join(publicDir, 'icon.svg'), masterSvg.trim());
console.log('Created public/icon.svg');

// 2. Create Maskable SVG (Extra safe zone padding so Android squircle won't clip)
const maskableSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGradM" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#059669" />
      <stop offset="100%" stop-color="#047857" />
    </linearGradient>
    <linearGradient id="bagGradM" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="100%" stop-color="#f0fdf4" />
    </linearGradient>
    <linearGradient id="accentGradM" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>
  </defs>

  <!-- Full-bleed background for maskable icon -->
  <rect width="512" height="512" fill="url(#bgGradM)" />

  <!-- Scaled down to 74% inside safe zone -->
  <g transform="translate(66, 66) scale(0.74)">
    <!-- Bag handles -->
    <path d="M196 170 C196 110, 316 110, 316 170" fill="none" stroke="#ffffff" stroke-width="26" stroke-linecap="round" />
    
    <!-- Bag body -->
    <path d="M140 180 L372 180 L350 400 C348 412, 338 420, 326 420 L186 420 C174 420, 164 412, 162 400 Z" fill="url(#bagGradM)" />
    
    <!-- Spark / Trend line -->
    <path d="M185 340 L235 285 L280 315 L325 240" fill="none" stroke="#059669" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Euro coin -->
    <g transform="translate(330, 200)">
      <circle cx="0" cy="0" r="46" fill="url(#accentGradM)" stroke="#ffffff" stroke-width="6" />
      <text x="0" y="16" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="44" fill="#78350f" text-anchor="middle">€</text>
    </g>

    <!-- Eco Leaf -->
    <path d="M165 230 C165 200, 195 200, 205 210 C205 235, 180 245, 165 230 Z" fill="#10b981" />
  </g>
</svg>`;

// Generate standard PNG sizes
async function generateIcons() {
  const masterBuffer = Buffer.from(masterSvg);
  const maskableBuffer = Buffer.from(maskableSvg);

  const iconSizes = [
    { name: 'pwa-192x192.png', size: 192, buffer: masterBuffer },
    { name: 'pwa-512x512.png', size: 512, buffer: masterBuffer },
    { name: 'pwa-maskable-512x512.png', size: 512, buffer: maskableBuffer },
    { name: 'apple-touch-icon.png', size: 180, buffer: masterBuffer },
    { name: 'pwa-96x96.png', size: 96, buffer: masterBuffer },
    { name: 'pwa-128x128.png', size: 128, buffer: masterBuffer },
    { name: 'pwa-256x256.png', size: 256, buffer: masterBuffer },
    { name: 'pwa-384x384.png', size: 384, buffer: masterBuffer },
    { name: 'favicon-32x32.png', size: 32, buffer: masterBuffer },
    { name: 'favicon-16x16.png', size: 16, buffer: masterBuffer },
  ];

  for (const icon of iconSizes) {
    const dest = path.join(publicDir, icon.name);
    await sharp(icon.buffer)
      .resize(icon.size, icon.size)
      .png({ quality: 100, compressionLevel: 9 })
      .toFile(dest);
    console.log(`Generated ${icon.name} (${icon.size}x${icon.size})`);
  }

  // Generate Mobile Narrow Screenshot (750x1334)
  const narrowScreenshotSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="750" height="1334" viewBox="0 0 750 1334">
    <rect width="750" height="1334" fill="#f8fafc" />
    
    <!-- Top Bar -->
    <rect width="750" height="110" fill="#059669" />
    <text x="40" y="68" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="34" fill="#ffffff">Économat</text>
    <rect x="520" y="38" width="190" height="44" rx="22" fill="#047857" />
    <text x="615" y="66" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="18" fill="#fef08a" text-anchor="middle">★ Club Actif</text>
    
    <!-- Hero Banner -->
    <rect x="30" y="140" width="690" height="230" rx="24" fill="#ffffff" stroke="#e2e8f0" stroke-width="2" />
    <text x="60" y="195" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="30" fill="#0f172a">Le Waze du panier de courses</text>
    <text x="60" y="235" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="20" fill="#475569">Comparez Lidl, Aldi, Leclerc, Carrefour &amp; Intermarché</text>
    
    <!-- Stats Pill -->
    <rect x="60" y="270" width="190" height="70" rx="16" fill="#ecfdf5" />
    <text x="155" y="302" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="24" fill="#059669" text-anchor="middle">-27%</text>
    <text x="155" y="326" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#065f46" text-anchor="middle">Économie moyenne</text>

    <rect x="270" y="270" width="190" height="70" rx="16" fill="#eff6ff" />
    <text x="365" y="302" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="24" fill="#2563eb" text-anchor="middle">5 Enseignes</text>
    <text x="365" y="326" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#1e40af" text-anchor="middle">Drive &amp; Rayons</text>

    <!-- Feature Cards -->
    <rect x="30" y="400" width="690" height="260" rx="24" fill="#ffffff" stroke="#e2e8f0" stroke-width="2" />
    <text x="60" y="450" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="24" fill="#0f172a">🏆 Comparateur Drive Multi-Enseignes</text>
    <rect x="60" y="480" width="630" height="50" rx="12" fill="#f1f5f9" />
    <text x="80" y="512" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="600" font-size="18" fill="#1e293b">Lidl Drive : 42,30 € (Le moins cher)</text>
    <rect x="60" y="540" width="630" height="50" rx="12" fill="#f8fafc" />
    <text x="80" y="572" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="600" font-size="18" fill="#475569">E.Leclerc Drive : 44,15 € (+1,85 €)</text>
    <rect x="60" y="600" width="630" height="44" rx="12" fill="#f8fafc" />
    <text x="80" y="628" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="600" font-size="18" fill="#475569">Aldi Drive : 44,80 € (+2,50 €)</text>

    <!-- Recipes preview card -->
    <rect x="30" y="690" width="690" height="280" rx="24" fill="#ffffff" stroke="#e2e8f0" stroke-width="2" />
    <text x="60" y="740" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="24" fill="#0f172a">🍳 Recettes à coût réel calculé</text>
    <rect x="60" y="770" width="630" height="70" rx="16" fill="#f0fdf4" stroke="#86efac" stroke-width="1.5" />
    <text x="90" y="805" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="20" fill="#166534">Dahl de lentilles corail &amp; coco</text>
    <text x="90" y="828" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" fill="#15803d">1,18 € / portion (cuisson 0,12 € comprise)</text>

    <!-- Bottom Navigation Bar -->
    <rect y="1224" width="750" height="110" fill="#ffffff" stroke="#e2e8f0" stroke-width="2" />
    <circle cx="150" cy="1265" r="22" fill="#ecfdf5" />
    <text x="150" y="1302" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#059669" text-anchor="middle" font-weight="700">Accueil</text>
    <text x="375" y="1302" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#64748b" text-anchor="middle">Comparateur</text>
    <text x="600" y="1302" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#64748b" text-anchor="middle">Club ⭐</text>
  </svg>`;

  await sharp(Buffer.from(narrowScreenshotSvg))
    .png({ quality: 95 })
    .toFile(path.join(screenshotsDir, 'narrow-home.png'));
  console.log('Generated public/screenshots/narrow-home.png');

  // Generate Desktop Wide Screenshot (1280x720)
  const wideScreenshotSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <rect width="1280" height="720" fill="#f8fafc" />

    <!-- Header -->
    <rect width="1280" height="70" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" />
    <rect x="40" y="16" width="38" height="38" rx="10" fill="#059669" />
    <text x="90" y="42" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="22" fill="#0f172a">Économat</text>
    <text x="210" y="42" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#64748b">Le Waze du panier de courses</text>
    
    <rect x="940" y="16" width="150" height="38" rx="10" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="1" />
    <text x="1015" y="40" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="14" fill="#059669" text-anchor="middle">★ Club Premium</text>
    
    <circle cx="1130" cy="35" r="18" fill="#e2e8f0" />
    <text x="1130" y="40" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="14" fill="#334155" text-anchor="middle">GP</text>

    <!-- Two-column dashboard -->
    <!-- Column 1: Drive Comparator -->
    <rect x="40" y="100" width="580" height="580" rx="20" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" />
    <text x="70" y="145" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="20" fill="#0f172a">Comparateur Drive 5 Enseignes</text>
    <text x="70" y="175" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#64748b">Panier optimisé avec Lidl, Aldi, Leclerc, Carrefour, Intermarché</text>

    <!-- Store Rows -->
    <rect x="70" y="205" width="520" height="65" rx="14" fill="#f0fdf4" stroke="#86efac" stroke-width="2" />
    <text x="95" y="244" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="17" fill="#166534">1. Lidl Drive</text>
    <text x="565" y="244" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="19" fill="#15803d" text-anchor="end">42,30 €</text>

    <rect x="70" y="285" width="520" height="60" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" />
    <text x="95" y="322" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="600" font-size="16" fill="#334155">2. E.Leclerc Drive</text>
    <text x="565" y="322" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="17" fill="#334155" text-anchor="end">44,15 € (+1,85 €)</text>

    <rect x="70" y="360" width="520" height="60" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" />
    <text x="95" y="397" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="600" font-size="16" fill="#334155">3. Aldi Drive</text>
    <text x="565" y="397" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="17" fill="#334155" text-anchor="end">44,80 € (+2,50 €)</text>

    <rect x="70" y="435" width="520" height="60" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" />
    <text x="95" y="472" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="600" font-size="16" fill="#334155">4. Intermarché</text>
    <text x="565" y="472" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="17" fill="#334155" text-anchor="end">47,60 € (+5,30 €)</text>

    <rect x="70" y="510" width="520" height="60" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" />
    <text x="95" y="547" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="600" font-size="16" fill="#334155">5. Carrefour Drive</text>
    <text x="565" y="547" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="17" fill="#334155" text-anchor="end">49,20 € (+6,90 €)</text>

    <!-- Column 2: Placard & Anti-Gaspi -->
    <rect x="660" y="100" width="580" height="580" rx="20" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" />
    <text x="690" y="145" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="20" fill="#0f172a">Mon Placard &amp; Détection Anti-Gaspi</text>
    <text x="690" y="175" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#64748b">Déduction automatique des ingrédients déjà en stock</text>

    <rect x="690" y="205" width="520" height="150" rx="16" fill="#fefce8" stroke="#fef08a" stroke-width="1.5" />
    <text x="715" y="245" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="17" fill="#854d0e">💡 4 ingrédients disponibles détectés</text>
    <text x="715" y="280" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15" fill="#a16207">Riz Basmati (800g), Huile d'olive (500ml), Oignons (4 unités), Sel &amp; Épices.</text>
    <text x="715" y="325" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="15" fill="#15803d">Économie directe sur ce panier : 7,40 € non rachetés inutilement !</text>

    <rect x="690" y="380" width="520" height="270" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1" />
    <text x="715" y="420" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="17" fill="#0f172a">Mode PWA Standalone &amp; Hors-Ligne</text>
    <text x="715" y="455" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#475569">✓ Accès instantané à vos listes et recettes en rayon même sans 4G/5G</text>
    <text x="715" y="490" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#475569">✓ Mises à jour automatiques en arrière-plan</text>
    <text x="715" y="525" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#475569">✓ Conforme aux standards Google Play, Apple &amp; Windows Store</text>
  </svg>`;

  await sharp(Buffer.from(wideScreenshotSvg))
    .png({ quality: 95 })
    .toFile(path.join(screenshotsDir, 'wide-dashboard.png'));
  console.log('Generated public/screenshots/wide-dashboard.png');
}

generateIcons().catch((err) => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
