import type { HdrPngInput } from './types'

/**
 * Read an independent sRGB buffer and release temporary decoder resources.
 *
 * @param input - Encoded image, decoded bitmap or raw pixels.
 * @returns Unpremultiplied RGBA samples in the original dimensions.
 */
export async function readPixels(input: HdrPngInput): Promise<ImageData> {
  if (input instanceof Blob) {
    const bitmap = await createImageBitmap(input)

    try {
      return readCanvas(bitmap)
    } finally {
      bitmap.close()
    }
  }

  // Bypass canvas premultiplication to preserve RGB even at zero alpha.
  if (
    input instanceof ImageData &&
    input.colorSpace === 'srgb' &&
    input.data instanceof Uint8ClampedArray
  ) {
    return new ImageData(input.data.slice(), input.width, input.height)
  }

  return readCanvas(input)
}

/**
 * Let the browser color-manage bitmap and wide-gamut inputs.
 *
 * @param input - Decoded source with a non-empty pixel buffer.
 * @returns A fresh 8-bit sRGB image.
 */
function readCanvas(input: ImageBitmap | ImageData): ImageData {
  const { width, height } = input

  if (!width || !height) {
    throw new RangeError('Image dimensions must be positive')
  }

  const canvas =
    typeof OffscreenCanvas === 'undefined'
      ? document.createElement('canvas')
      : new OffscreenCanvas(width, height)

  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { colorSpace: 'srgb' })

  // TypeScript 6 infers a wider context union for DOM and offscreen canvases.
  if (!context || !('getImageData' in context)) {
    throw new Error('Could not create a 2D canvas context')
  }

  if (input instanceof ImageData) {
    context.putImageData(input, 0, 0)
  } else {
    context.drawImage(input, 0, 0)
  }

  return context.getImageData(0, 0, width, height)
}
