import { CICP, PNG_SIGNATURE } from './constants'
import { ICC_PROFILE } from './profile'

/**
 * PNG CRC-32 table using the reflected IEEE polynomial.
 */
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index

  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  }

  return value
})

/**
 * Frame a PNG payload with a big-endian length and checksum.
 * @param type - Four ASCII letters identifying the chunk.
 * @param data - Chunk payload.
 * @returns Complete chunk ready for concatenation.
 */
function chunk(
  type: string,
  data = new Uint8Array(0),
): Uint8Array<ArrayBuffer> {
  // Length, type and CRC each occupy four bytes.
  const bytes = new Uint8Array(data.length + 12)
  const view = new DataView(bytes.buffer)

  view.setUint32(0, data.length)
  bytes.set(new TextEncoder().encode(type), 4)
  bytes.set(data, 8)

  // PNG includes the type and payload in the CRC, excluding the length.
  let crc = 0xffffffff

  for (let i = 4; i < bytes.length - 4; i++) {
    crc = (CRC_TABLE[(crc ^ view.getUint8(i)) & 255] ?? 0) ^ (crc >>> 8)
  }

  view.setUint32(bytes.length - 4, ~crc)

  return bytes
}

/**
 * Build the compressed ICC chunk shared by both conversion modes.
 * @returns Named Rec.2100 PQ profile with PNG compression method zero.
 */
function profileChunk(): Uint8Array<ArrayBuffer> {
  const name = new TextEncoder().encode('Rec2100PQ')
  const profile = Uint8Array.from(atob(ICC_PROFILE), char => char.charCodeAt(0))
  // Leave zero bytes for the name terminator and compression method.
  const data = new Uint8Array(name.length + 2 + profile.length)

  data.set(name)
  data.set(profile, name.length + 2)

  return chunk('iCCP', data)
}

/**
 * Encode pixels directly to avoid canvas alpha rounding and SDR metadata.
 * @param data - RGBA bytes in row-major order.
 * @param width - Pixel columns.
 * @param height - Pixel rows.
 * @returns A non-interlaced PNG with full-range RGB signaling.
 */
export async function encodePng(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): Promise<Blob> {
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)

  view.setUint32(0, width)
  view.setUint32(4, height)
  header[8] = 8 // Bits per sample.
  header[9] = 6 // Truecolor with alpha.

  const stride = width * 4
  const rows = new Uint8Array((stride + 1) * height)

  for (let y = 0; y < height; y++) {
    const start = y * stride
    const offset = start + y

    // PNG Sub filter stores differences from the preceding RGBA pixel.
    rows[offset] = 1
    rows.set(data.subarray(start, start + 4), offset + 1)

    for (let x = 4; x < stride; x++) {
      rows[offset + 1 + x] = (data[start + x] ?? 0) - (data[start + x - 4] ?? 0)
    }
  }

  const stream = new Blob([rows])
    .stream()
    .pipeThrough(new CompressionStream('deflate'))
  const compressed = await new Response(stream).arrayBuffer()

  return new Blob(
    [
      PNG_SIGNATURE,
      chunk('IHDR', header),
      chunk('cICP', CICP),
      profileChunk(),
      chunk('IDAT', new Uint8Array(compressed)),
      chunk('IEND'),
    ],
    { type: 'image/png' },
  )
}
