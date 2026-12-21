import { convertToPq } from './color'
import { DEFAULT_PEAK, HDR_MODE, PQ_MAX, REFERENCE_WHITE } from './constants'
import { encodePng } from './png'
import type { HdrPngInput, HdrPngOptions } from './types'
import { readPixels } from './utils'

/**
 * Create a full-size 8-bit RGBA PNG with Rec.2100 PQ metadata.
 * @param input - SDR source. Caller-owned bitmaps remain open.
 * @param options - Conversion mode and target white luminance.
 * @returns An image/png Blob with both cICP and iCCP chunks.
 *
 * @example
 * ```typescript
 * import { toHdrPng } from 'hdr-png'
 *
 * const pixels = new ImageData(new Uint8ClampedArray([255, 255, 255, 255]), 1)
 * const png = await toHdrPng(pixels, { peakNits: 1000 })
 * console.log(png.type) // 'image/png'
 * ```
 */
export async function toHdrPng(
  input: HdrPngInput,
  options: HdrPngOptions = {},
): Promise<Blob> {
  const { mode = HDR_MODE.CONVERT, peakNits = DEFAULT_PEAK } = options

  if (!Object.values(HDR_MODE).includes(mode)) {
    throw new TypeError(
      `mode must be "${HDR_MODE.CONVERT}" or "${HDR_MODE.ASSIGN}"`,
    )
  }

  if (
    mode === HDR_MODE.CONVERT &&
    (!Number.isFinite(peakNits) ||
      peakNits < REFERENCE_WHITE ||
      peakNits > PQ_MAX)
  ) {
    throw new RangeError(
      `peakNits must be between ${REFERENCE_WHITE} and ${PQ_MAX}`,
    )
  }

  const { data, width, height } = await readPixels(input)

  if (mode === HDR_MODE.CONVERT) {
    convertToPq(data, peakNits)
  }

  return encodePng(data, width, height)
}
