# hdr-png

[![CI](https://github.com/ntnyq/hdr-png/workflows/CI/badge.svg)](https://github.com/ntnyq/hdr-png/actions)
[![NPM VERSION](https://img.shields.io/npm/v/hdr-png.svg)](https://www.npmjs.com/package/hdr-png)
[![NPM DOWNLOADS](https://img.shields.io/npm/dy/hdr-png.svg)](https://www.npmjs.com/package/hdr-png)
[![LICENSE](https://img.shields.io/github/license/ntnyq/hdr-png.svg)](https://github.com/ntnyq/hdr-png/blob/main/LICENSE)

Convert SDR images to Rec. 2100 PQ HDR PNGs in the browser. Written in TypeScript, `hdr-png` processes images locally and has no runtime dependencies.

[Open the playground](https://hdr-png.ntnyq.dev) or run it locally with `pnpm play:dev` after `pnpm install`.

## Installation

```shell
pnpm add hdr-png
```

## Usage

```ts
import { toHdrPng } from 'hdr-png'

async function download(file: File) {
  const png = await toHdrPng(file, { peakNits: 1000 })
  const url = URL.createObjectURL(png)
  const link = document.createElement('a')
  link.href = url
  link.download = 'avatar.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
```

## API

```ts
import { HDR_MODE } from 'hdr-png'

type HdrMode = (typeof HDR_MODE)[keyof typeof HDR_MODE]
type HdrPngInput = Blob | ImageBitmap | ImageData

interface HdrPngOptions {
  mode?: HdrMode
  peakNits?: number
}

declare function toHdrPng(
  input: HdrPngInput,
  options?: HdrPngOptions,
): Promise<Blob>
```

`toHdrPng` accepts a `Blob` (including a `File`) in any image format the browser can decode, an `ImageBitmap`, or raw pixel data as `ImageData`. It returns a `Blob` with the MIME type `image/png` containing a single 8-bit RGBA image. The output preserves the decoded dimensions and transparency but discards source metadata such as EXIF. If you pass an `ImageBitmap`, you are responsible for closing it.

| Option     | Default     | Description                                                                                                         |
| ---------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `mode`     | `'convert'` | Use `'convert'` to transform pixel values or `'assign'` to apply the PQ profile directly to the decoded sRGB bytes. |
| `peakNits` | `600`       | Target luminance for pure white in cd/m², from 203 to 10,000. Ignored in `'assign'` mode.                           |

### Conversion modes

You can use the exported constants or their string values.

```ts
import { HDR_MODE, toHdrPng } from 'hdr-png'

const converted = await toHdrPng(file, { mode: HDR_MODE.CONVERT })
const assigned = await toHdrPng(file, { mode: HDR_MODE.ASSIGN })
```

`convert` linearizes the sRGB values and converts them to the BT.2020 color space. For each pixel, let `m` be the largest of the three linear RGB channel values. The converter multiplies each channel by `203 + (peakNits - 203) * m²` before applying ST 2084 PQ encoding. This curve primarily boosts highlights. Set `peakNits` to `203` to disable the extra boost.

`assign` interprets the sRGB bytes directly as BT.2020 PQ values. Pure white maps to 10,000 nits, and images may look overexposed or show color shifts. To preserve the exact RGB bytes, pass 8-bit sRGB `ImageData`. For other inputs, color management and alpha premultiplication may change RGB values when the browser reads pixels from a canvas.

### Browser requirements

The encoder uses `CompressionStream('deflate')`. The browser decodes files with `createImageBitmap` and reads bitmap pixels using `OffscreenCanvas` or an HTML canvas with a 2D context. Display brightness depends on HDR support in the display, operating system, and browser. Platforms that re-encode uploaded images may strip HDR metadata.

### Color profile

The encoder writes the `cICP` (`09 10 00 01`) and `iCCP` chunks according to the [PNG specification (Third Edition)](https://www.w3.org/TR/png-3/#cICP-chunk). The embedded Rec2100PQ ICC profile was generated with [libjxl](https://github.com/libjxl/libjxl) 0.13.0. Its `cprt` tag specifies CC0. Run the following commands to regenerate the Base64 data in `src/profile.ts`.

```shell
printf 'P6\n1 1\n255\nabc' > input.ppm
cjxl input.ppm a.jxl -x color_space=RGB_D65_202_Rel_PeQ -d 0
djxl a.jxl a.png --icc_out=profile.icc
node -e "console.log(require('node:zlib').deflateSync(require('node:fs').readFileSync('profile.icc')).toString('base64'))"
```

## License

[MIT](./LICENSE) License © 2026-PRESENT [ntnyq](https://github.com/ntnyq)
