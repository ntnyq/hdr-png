import { PQ_MAX, REFERENCE_WHITE } from './constants'

/**
 * Inverse sRGB transfer function tabulated for all 8-bit channel values.
 */
const LINEAR = Float64Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255

  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
})

/**
 * Apply the inverse SMPTE ST 2084 EOTF.
 * @param nits - Absolute channel luminance in cd/m².
 * @returns PQ code scaled for rounding by Uint8ClampedArray.
 */
function encodePq(nits: number): number {
  // ST 2084 defines the exponents and rational coefficients as exact fractions.
  const power = (nits / PQ_MAX) ** (2610 / 16384)

  return (
    255 *
    ((3424 / 4096 + (2413 / 128) * power) / (1 + (2392 / 128) * power)) **
      (2523 / 32)
  )
}

/**
 * Convert sRGB to Rec.2100 PQ in place, preserving alpha.
 * @param pixels - Private buffer of unpremultiplied RGBA pixels.
 * @param peakNits - Target luminance for white in cd/m².
 */
export function convertToPq(pixels: Uint8ClampedArray, peakNits: number) {
  const data = pixels

  for (let i = 0; i < data.length; i += 4) {
    const r = LINEAR[data[i] ?? 0] ?? 0
    const g = LINEAR[data[i + 1] ?? 0] ?? 0
    const b = LINEAR[data[i + 2] ?? 0] ?? 0

    // Linear sRGB to linear BT.2020 via XYZ, both with a D65 white point.
    const red = 0.627403896 * r + 0.329283038 * g + 0.043313066 * b
    const green = 0.069097289 * r + 0.919540395 * g + 0.011362316 * b
    const blue = 0.016391439 * r + 0.088013308 * g + 0.895595253 * b

    // A shared quadratic gain preserves chromaticity and favors highlights.
    const scale =
      REFERENCE_WHITE +
      (peakNits - REFERENCE_WHITE) * Math.max(red, green, blue) ** 2

    data[i] = encodePq(red * scale)
    data[i + 1] = encodePq(green * scale)
    data[i + 2] = encodePq(blue * scale)
  }
}
