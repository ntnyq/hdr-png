import { toHdrPng } from 'hdr-png'
import type { HdrPngOptions } from 'hdr-png'

interface Request {
  image: File | string
  options: HdrPngOptions
}

declare const self: {
  postMessage: (value: Blob | null, transfer: Transferable[]) => void
}

async function convert({ image, options }: Request) {
  const input =
    typeof image === 'string'
      ? await fetch(image).then(response => response.blob())
      : image

  return toHdrPng(input, options)
}

addEventListener('message', ({ data }: MessageEvent<Request>) => {
  convert(data)
    .then(blob => self.postMessage(blob, []))
    .catch(() => self.postMessage(null, []))
})
