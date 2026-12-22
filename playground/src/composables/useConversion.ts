import { HDR_MODE } from 'hdr-png'
import type { HdrMode } from 'hdr-png'
import { ref, shallowRef, watch } from 'vue'
import { DEFAULT_PEAK } from '../../../src/constants'
import sample from '../assets/alpenglow.webp'

function useSource() {
  const file = shallowRef<File>()
  const source = ref(sample)

  watch(file, (image, _, cleanup) => {
    if (!image) {
      source.value = sample

      return
    }

    const url = URL.createObjectURL(image)

    source.value = url
    cleanup(() => URL.revokeObjectURL(url))
  })

  return {
    file,
    source,
  }
}

function startConversion(
  image: File | undefined,
  mode: HdrMode,
  peakNits: number,
  finish: (result: Blob | null) => void,
) {
  let worker: Worker | undefined

  function complete(result: Blob | null) {
    worker?.terminate()
    finish(result)
  }

  try {
    worker = new Worker(new URL('../convert.worker.ts', import.meta.url), {
      type: 'module',
    })

    worker.addEventListener('error', () => complete(null))
    worker.addEventListener('message', ({ data }: MessageEvent<Blob | null>) =>
      complete(data),
    )
    worker.postMessage(
      {
        image: image ?? new URL(sample, location.href).href,
        options: { mode, peakNits },
      },
      [],
    )

    return worker
  } catch {
    complete(null)

    return undefined
  }
}

function usePreview() {
  const preview = ref('')

  watch(preview, (url, _, cleanup) => {
    if (url) {
      cleanup(() => URL.revokeObjectURL(url))
    }
  })

  return preview
}

export function useConversion() {
  const { file, source } = useSource()
  const preview = usePreview()
  const isPending = ref(true)
  const size = ref(0)
  const mode = ref<HdrMode>(HDR_MODE.CONVERT)
  const peak = ref<number>(DEFAULT_PEAK)
  const hasFailed = ref(false)

  watch(
    [file, mode, peak],
    ([image, selected, nits], previous, cleanup) => {
      if (image !== previous[0]) {
        preview.value = ''
      }

      isPending.value = true
      hasFailed.value = false
      let worker: Worker | undefined

      const timer = window.setTimeout(() => {
        worker = startConversion(image, selected, nits, result => {
          preview.value = result ? URL.createObjectURL(result) : ''
          size.value = result?.size ?? 0
          hasFailed.value = !result
          isPending.value = false
        })
      }, 120)

      cleanup(() => {
        clearTimeout(timer)
        worker?.terminate()
      })
    },
    { immediate: true },
  )

  return {
    file,
    source,
    preview,
    isPending,
    size,
    mode,
    peak,
    hasFailed,
  }
}
