const { createCanvas, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');
const https = require('https');

// Download Inter font first, then generate images
const FONT_URL = 'https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuI6fAZ9hjp-Ek-_EeA.woff2';
const FONT_PATH = path.join(__dirname, 'Inter-Light.ttf');

async function downloadFont() {
  // We'll use a TTF version instead
  const TTF_URL = 'https://github.com/rsms/inter/raw/master/docs/font-files/Inter-Light.woff2';

  // Skip font download, use system font or create without custom font
  console.log('Generating assets with system font...');
  return true;
}

function generateAppIcon() {
  const size = 1024;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Black background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  // TYPE3 text
  ctx.fillStyle = '#ffffff';
  ctx.font = '300 180px Inter, -apple-system, Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '32px';

  // Draw text with manual letter spacing
  const text = 'TYPE3';
  const letterSpacing = 32;
  const fontSize = 180;
  ctx.font = `300 ${fontSize}px Arial`;

  let totalWidth = 0;
  for (let char of text) {
    totalWidth += ctx.measureText(char).width + letterSpacing;
  }
  totalWidth -= letterSpacing; // Remove last spacing

  let x = (size - totalWidth) / 2;
  const y = size / 2 - 20;

  for (let char of text) {
    ctx.fillText(char, x + ctx.measureText(char).width / 2, y);
    x += ctx.measureText(char).width + letterSpacing;
  }

  // White underline
  const lineWidth = 280;
  const lineHeight = 2;
  const lineY = y + 70;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect((size - lineWidth) / 2, lineY, lineWidth, lineHeight);

  return canvas;
}

function generateSplashScreen() {
  const width = 1284;
  const height = 2778;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Black background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // TYPE3 text
  ctx.fillStyle = '#ffffff';
  const fontSize = 120;
  ctx.font = `300 ${fontSize}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Draw text with manual letter spacing
  const text = 'TYPE3';
  const letterSpacing = 24;

  let totalWidth = 0;
  for (let char of text) {
    totalWidth += ctx.measureText(char).width + letterSpacing;
  }
  totalWidth -= letterSpacing;

  let x = (width - totalWidth) / 2;
  const y = height / 2 - 40;

  for (let char of text) {
    ctx.fillText(char, x + ctx.measureText(char).width / 2, y);
    x += ctx.measureText(char).width + letterSpacing;
  }

  // Tagline
  ctx.fillStyle = '#666666';
  const tagFontSize = 24;
  ctx.font = `300 ${tagFontSize}px Arial`;

  const tagline = 'CLIMB THE LEADERBOARD.';
  const tagLetterSpacing = 8;

  let tagWidth = 0;
  for (let char of tagline) {
    tagWidth += ctx.measureText(char).width + tagLetterSpacing;
  }
  tagWidth -= tagLetterSpacing;

  x = (width - tagWidth) / 2;
  const tagY = y + 80;

  for (let char of tagline) {
    ctx.fillText(char, x + ctx.measureText(char).width / 2, tagY);
    x += ctx.measureText(char).width + tagLetterSpacing;
  }

  return canvas;
}

async function main() {
  const assetsDir = path.join(__dirname, '..', 'assets', 'images');

  // Ensure directory exists
  if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir, { recursive: true });
  }

  console.log('Generating app icon (1024x1024)...');
  const iconCanvas = generateAppIcon();
  const iconBuffer = iconCanvas.toBuffer('image/png');
  fs.writeFileSync(path.join(assetsDir, 'icon.png'), iconBuffer);
  console.log('✓ Saved icon.png');

  console.log('Generating splash screen (1284x2778)...');
  const splashCanvas = generateSplashScreen();
  const splashBuffer = splashCanvas.toBuffer('image/png');
  fs.writeFileSync(path.join(assetsDir, 'splash.png'), splashBuffer);
  console.log('✓ Saved splash.png');

  console.log('\nDone! Assets saved to assets/images/');
}

main().catch(console.error);
