import { crc32, inflateSync } from 'node:zlib'
import { afterEach, expect, it, vi } from 'vitest'
import { HDR_MODE, toHdrPng } from '../src'

class Pixels {
  colorSpace = 'srgb'
  data: Uint8ClampedArray
  width: number
  height: number

  constructor(data: Uint8ClampedArray, width: number, height: number) {
    this.data = data
    this.width = width
    this.height = height
  }
}

afterEach(() => vi.unstubAllGlobals())

function image(values: number[], width = 1) {
  vi.stubGlobal('ImageData', Pixels)

  return new ImageData(
    new Uint8ClampedArray(values),
    width,
    values.length / (4 * width),
  )
}

async function parse(blob: Blob) {
  expect(blob.type).toBe('image/png')
  const bytes = Buffer.from(await blob.arrayBuffer())

  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  const chunks = new Map<string, Buffer>()

  for (let i = 8; i < bytes.length;) {
    const end = i + 8 + bytes.readUInt32BE(i)
    const type = bytes.toString('ascii', i + 4, i + 8)

    expect(chunks.has(type)).toBe(false)
    expect(crc32(bytes.subarray(i + 4, end))).toBe(bytes.readUInt32BE(end))
    chunks.set(type, bytes.subarray(i + 8, end))
    i = end + 4
  }

  expect([...chunks.keys()]).toStrictEqual([
    'IHDR',
    'cICP',
    'iCCP',
    'IDAT',
    'IEND',
  ])

  function get(type: string) {
    const value = chunks.get(type)

    if (!value) {
      throw new Error(type)
    }

    return value
  }

  const rows = inflateSync(get('IDAT'))
  const stride = get('IHDR').readUInt32BE(0) * 4

  expect(rows).toHaveLength((stride + 1) * get('IHDR').readUInt32BE(4))
  const pixels = []

  for (let start = 0; start < rows.length; start += stride + 1) {
    expect(rows[start]).toBe(1)

    for (let i = start + 1; i <= start + stride; i++) {
      const left = i > start + 4 ? rows.readUInt8(i - 4) : 0

      rows[i] = rows.readUInt8(i) + left
      pixels.push(rows.readUInt8(i))
    }
  }

  return {
    get,
    pixels,
  }
}

it('embeds matching full-range PQ metadata', async () => {
  const { get } = await parse(await toHdrPng(image([255, 255, 255, 255])))

  expect([...get('IHDR')]).toStrictEqual([
    0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0,
  ])
  expect([...get('cICP')]).toStrictEqual([9, 16, 0, 1])
  const iccp = get('iCCP')
  const offset = iccp.indexOf(0)

  expect(iccp.readUInt8(offset + 1)).toBe(0)
  const profile = inflateSync(iccp.subarray(offset + 2))

  expect(profile.readUInt32BE(0)).toBe(profile.length)
  expect(profile.toString('ascii', 36, 40)).toBe('acsp')
  const tag = profile.lastIndexOf('cicp')

  expect(tag).toBeGreaterThan(128)
  expect(profile.subarray(tag + 8, tag + 12)).toStrictEqual(get('cICP'))
})

it('matches Color.js Rec.2100 PQ vectors at the default peak', async () => {
  const input = image(
    [255, 0, 0, 127, 0, 255, 0, 1, 0, 0, 255, 0, 128, 128, 128, 255],
    2,
  )
  const original = input.data.slice()
  const { pixels } = await parse(await toHdrPng(input))

  expect(pixels).toStrictEqual([
    151, 96, 66, 127, 144, 172, 111, 1, 94, 66, 171, 0, 111, 111, 111, 255,
  ])
  expect(input.data).toStrictEqual(original)
})

it.each([
  [203, 148],
  [600, 178],
  [1000, 192],
  [10000, 255],
])('maps white to %i nits', async (peakNits, code) => {
  const { pixels } = await parse(
    await toHdrPng(image([0, 0, 0, 255, 255, 255, 255, 200]), { peakNits }),
  )

  expect(pixels).toStrictEqual([0, 0, 0, 255, code, code, code, 200])
})

it('exposes stable mode values', () => {
  expect(HDR_MODE).toStrictEqual({ CONVERT: 'convert', ASSIGN: 'assign' })
})

it('rejects unknown modes before decoding', async () => {
  // @ts-expect-error Check invalid input from JavaScript callers.
  await expect(toHdrPng(new Blob(), { mode: 'unknown' })).rejects.toThrow(
    TypeError,
  )
})

it('assigns PQ without changing sRGB bytes', async () => {
  const input = image([5, 7, 9, 0, 255, 66, 44, 1], 2)
  const { pixels } = await parse(
    await toHdrPng(input, { mode: HDR_MODE.ASSIGN, peakNits: 0 }),
  )

  expect(pixels).toStrictEqual([...input.data])
})

it.each([NaN, Infinity, 202, 10001])(
  'rejects invalid peak %s before decoding',
  async peakNits => {
    await expect(toHdrPng(new Blob(), { peakNits })).rejects.toThrow(RangeError)
  },
)

it('closes only temporary bitmaps on canvas failure', async () => {
  const close = vi.fn<() => void>()
  const bitmap = { width: 1, height: 1, close }

  vi.stubGlobal('createImageBitmap', async () => bitmap)
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext() {
        return null
      }
    },
  )
  await expect(toHdrPng(new Blob())).rejects.toThrow('2D canvas')
  expect(close).toHaveBeenCalledOnce()
})
