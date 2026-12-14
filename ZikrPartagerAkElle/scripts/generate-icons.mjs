import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { deflateSync } from 'node:zlib'

const root = resolve(import.meta.dirname, '..')
const output = resolve(root, 'public')

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value
  for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1
  return crc >>> 0
})

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const name = Buffer.from(type)
  const size = Buffer.alloc(4)
  size.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])))
  return Buffer.concat([size, name, data, checksum])
}

function paintCircle(pixels, size, centerX, centerY, radius, color) {
  const minX = Math.max(0, Math.floor(centerX - radius - 1))
  const maxX = Math.min(size - 1, Math.ceil(centerX + radius + 1))
  const minY = Math.max(0, Math.floor(centerY - radius - 1))
  const maxY = Math.min(size - 1, Math.ceil(centerY + radius + 1))
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const distance = Math.hypot(x + 0.5 - centerX, y + 0.5 - centerY)
      const alpha = Math.max(0, Math.min(1, radius + 0.8 - distance))
      if (!alpha) continue
      const index = (y * size + x) * 4
      for (let channel = 0; channel < 3; channel += 1) pixels[index + channel] = Math.round(pixels[index + channel] * (1 - alpha) + color[channel] * alpha)
      pixels[index + 3] = 255
    }
  }
}

function createIcon(size, { maskable = false, badge = false } = {}) {
  const pixels = Buffer.alloc(size * size * 4)
  const night = [19, 39, 44]
  const deep = [7, 17, 20]
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const mix = Math.min(1, Math.max(0, (x + y) / (size * 1.6)))
      const index = (y * size + x) * 4
      for (let channel = 0; channel < 3; channel += 1) pixels[index + channel] = Math.round(night[channel] * (1 - mix) + deep[channel] * mix)
      pixels[index + 3] = 255
    }
  }

  const scale = size / 512
  const safe = maskable ? 0.78 : 0.9
  const center = size / 2
  const orbit = 168 * scale * safe
  const beadRadius = 17 * scale * safe
  const beads = badge ? 12 : 18
  for (let index = 0; index < beads; index += 1) {
    const angle = (-225 + index * (270 / (beads - 1))) * Math.PI / 180
    const color = index % 6 === 0 ? [115, 167, 146] : [217, 173, 89]
    paintCircle(pixels, size, center + Math.cos(angle) * orbit, center + Math.sin(angle) * orbit, beadRadius, color)
  }
  paintCircle(pixels, size, center, center, 58 * scale * safe, [245, 234, 211])
  paintCircle(pixels, size, center, center, 43 * scale * safe, night)
  paintCircle(pixels, size, center, center, 11 * scale * safe, [217, 173, 89])

  const scanlines = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1)
    scanlines[row] = 0
    pixels.copy(scanlines, row + 1, y * size * 4, (y + 1) * size * 4)
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(scanlines, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

await mkdir(output, { recursive: true })
await Promise.all([
  writeFile(resolve(output, 'pwa-192x192.png'), createIcon(192)),
  writeFile(resolve(output, 'pwa-512x512.png'), createIcon(512)),
  writeFile(resolve(output, 'pwa-maskable-512x512.png'), createIcon(512, { maskable: true })),
  writeFile(resolve(output, 'apple-touch-icon.png'), createIcon(180)),
  writeFile(resolve(output, 'badge-96x96.png'), createIcon(96, { badge: true })),
])
