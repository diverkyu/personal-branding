/**
 * 승인된 KYU K와 라임 점으로 탭·홈 화면 아이콘을 만든다.
 * SVG·ICO·PNG는 같은 패스에서 생성한다. 결과 파일은 저장소에 커밋한다.
 *
 *   node scripts/make-app-icons.mjs
 *
 * - public/icons/icon-192.png, icon-512.png : 일반 아이콘(모서리 둥근 사각형)
 * - public/icons/icon-maskable-512.png      : 안드로이드가 원·둥근 사각형 등으로 잘라 쓰는 아이콘.
 *   배경을 가장자리까지 채우고, 모양은 가운데 안전 영역(지름 80%) 안에만 둔다
 * - src/app/icon.svg                     : 벡터 파비콘
 * - src/app/favicon.ico (16·32·48)        : 검색 로봇과 브라우저의 기본 파비콘 경로
 * - src/app/apple-icon.png (180)            : iPhone 홈 화면. iOS 가 모서리를 직접 둥글리므로 사각형을 꽉 채운다
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// src/styles/tokens.css의 남색, 라임, 페이퍼와 같은 값
const NAVY = "#071e29";
const LIME = "#d6f48a";
const PAPER = "#f4f4ec";
const K = "M6 7h4.5v8.1L18.1 7h5.5l-8.2 8.6L24.2 25h-5.9l-7.8-8.7V25H6z";

/** 글자와 점을 함께 줄여 플랫폼이 둥글게 잘라도 보이게 한다. */
function svg({ rounded = true, scale = 1 } = {}) {
  const offset = 16 - 16 * scale;
  const transform = scale === 1 ? "" : ` transform="translate(${offset} ${offset}) scale(${scale})"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="KYU">
  <rect width="32" height="32"${rounded ? ' rx="6"' : ""} fill="${NAVY}"/>
  <g${transform}>
    <path d="${K}" fill="${PAPER}" transform="translate(1.5 0) scale(.82 1)"/>
    <circle cx="25.5" cy="22.7" r="2.5" fill="${LIME}"/>
  </g>
</svg>\n`;
}

function png(size, options) {
  return sharp(Buffer.from(svg(options)), { density: (72 * size) / 32 })
    .resize(size, size)
    .png({ compressionLevel: 9 });
}

await writeFile(path.join(root, "src/app/icon.svg"), svg());
process.stdout.write("src/app/icon.svg\n");

const outputs = [
  { file: "public/icons/icon-192.png", size: 192 },
  { file: "public/icons/icon-512.png", size: 512 },
  // K와 점 전체를 가운데 지름 80% 원 안에 넣는다.
  { file: "public/icons/icon-maskable-512.png", size: 512, rounded: false, scale: 0.86 },
  { file: "src/app/apple-icon.png", size: 180, rounded: false, scale: 0.92 },
];

for (const { file, size, ...options } of outputs) {
  const target = path.join(root, file);
  await mkdir(path.dirname(target), { recursive: true });
  await png(size, options).toFile(target);
  process.stdout.write(`${file} (${size}×${size})\n`);
}

// Next.js가 ICO의 첫 이미지 크기를 메타데이터에 쓰므로 48px를 앞에 둔다.
const faviconSizes = [48, 32, 16];
const faviconImages = await Promise.all(faviconSizes.map(size => png(size).toBuffer()));
const icoHeaderSize = 6;
const icoEntrySize = 16;
const icoHeader = Buffer.alloc(icoHeaderSize + icoEntrySize * faviconSizes.length);
icoHeader.writeUInt16LE(1, 2); // ICO type
icoHeader.writeUInt16LE(faviconSizes.length, 4);
let imageOffset = icoHeader.length;
for (const [index, size] of faviconSizes.entries()) {
  const entry = icoHeaderSize + icoEntrySize * index;
  const length = faviconImages[index].length;
  icoHeader.writeUInt8(size, entry);
  icoHeader.writeUInt8(size, entry + 1);
  icoHeader.writeUInt16LE(1, entry + 4); // Color planes
  icoHeader.writeUInt16LE(32, entry + 6); // RGBA bits per pixel
  icoHeader.writeUInt32LE(length, entry + 8);
  icoHeader.writeUInt32LE(imageOffset, entry + 12);
  imageOffset += length;
}
await writeFile(path.join(root, "src/app/favicon.ico"), Buffer.concat([icoHeader, ...faviconImages]));
process.stdout.write("src/app/favicon.ico (16·32·48px)\n");
