// Custom minimalist rising-step multiplier icon for id-lembur-calc (#f5f3ec on #2f5746 sage).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(px, py, x, y, w, h, r) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const cx = Math.max(x + r, Math.min(x + w - r, px));
  const cy = Math.max(y + r, Math.min(y + h - r, py));
  return Math.hypot(px - cx, py - cy) <= r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const rad = n * 0.032;
  const bw = n * 0.145;
  const baseY = n * 0.78;
  const bars = [
    { x: n * 0.15, h: n * 0.21, color: 0xf5f3ec },
    { x: n * 0.34, h: n * 0.30, color: 0xf5f3ec },
    { x: n * 0.53, h: n * 0.43, color: 0xe6c373 },
    { x: n * 0.72, h: n * 0.56, color: 0xd9a441 }
  ];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      let color = 0x2f5746;
      // Baseline rule
      if (u >= n * 0.14 && u <= n * 0.87 && v >= baseY + n * 0.03 && v <= baseY + n * 0.065) {
        color = 0xf5f3ec;
      }
      for (const b of bars) {
        if (inRoundedRect(u, v, b.x, baseY - b.h, bw, b.h, rad)) {
          color = b.color;
          break;
        }
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
