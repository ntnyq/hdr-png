import type { HDR_MODE } from './constants'

/**
 * Mode values accepted by toHdrPng.
 */
export type HdrMode = (typeof HDR_MODE)[keyof typeof HDR_MODE]

/**
 * Browser image sources. File extends Blob.
 */
export type HdrPngInput = Blob | ImageBitmap | ImageData

/**
 * Controls how sRGB samples are interpreted in the output PNG.
 */
export interface HdrPngOptions {
  /**
   * Convert to Rec.2100 PQ or label the decoded sRGB bytes as PQ unchanged.
   *
   * @default HDR_MODE.CONVERT
   */
  mode?: HdrMode

  /**
   * Luminance of pure white in cd/m², from 203 to 10000. Ignored in assign
   * mode.
   *
   * @default 600
   */
  peakNits?: number
}
