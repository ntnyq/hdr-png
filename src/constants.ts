/**
 * Supported ways to interpret SDR samples in an HDR PNG.
 */
export const HDR_MODE = {
  /**
   * Convert sRGB samples to Rec.2100 PQ.
   */
  CONVERT: 'convert',
  /**
   * Assign Rec.2100 PQ metadata without changing decoded sRGB samples.
   */
  ASSIGN: 'assign',
} as const

/**
 * Diffuse white luminance in cd/m² from ITU-R BT.2408.
 */
export const REFERENCE_WHITE = 203

/**
 * Maximum absolute luminance in cd/m² supported by SMPTE ST 2084.
 */
export const PQ_MAX = 10000

/**
 * Default target for SDR white in cd/m².
 */
export const DEFAULT_PEAK = 600

/**
 * PNG signature, including the line ending and binary transfer checks.
 */
export const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])

/**
 * BT.2020 primaries, PQ transfer, identity matrix and full-range RGB.
 */
export const CICP = new Uint8Array([9, 16, 0, 1])
