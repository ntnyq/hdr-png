import { expect, it, onTestFinished, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useConversion } from '../src/composables/useConversion'

function BlockedWorker() {
  throw new Error('Worker blocked')
}

class TestWorker extends EventTarget {
  terminate() {}

  postMessage() {
    const data = new Blob(['png'])

    this.dispatchEvent(new MessageEvent('message', { data }))
  }
}

class RejectedMessageWorker extends TestWorker {
  override postMessage() {
    throw new Error('Message rejected')
  }
}

it.each([
  ['constructor', BlockedWorker, 0],
  ['postMessage', RejectedMessageWorker, 1],
] as const)(
  'allows another image after Worker %s throws',
  async (_, WorkerClass, terminations) => {
    const scope = effectScope()
    const terminate = vi.spyOn(TestWorker.prototype, 'terminate')

    vi.useFakeTimers()
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('location', new URL('https://example.com'))
    vi.stubGlobal('Worker', WorkerClass)
    onTestFinished(() => {
      scope.stop()
      terminate.mockRestore()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })

    const conversion = scope.run(useConversion)!

    vi.runAllTimers()
    expect(conversion.isPending.value).toBe(false)
    expect(conversion.hasFailed.value).toBe(true)
    expect(conversion.preview.value).toBe('')
    expect(conversion.size.value).toBe(0)
    expect(terminate).toHaveBeenCalledTimes(terminations)

    vi.stubGlobal('Worker', TestWorker)
    conversion.file.value = new File(['image'], 'retry.png')
    await nextTick()
    expect(conversion.isPending.value).toBe(true)
    expect(conversion.hasFailed.value).toBe(false)
    vi.runAllTimers()
    await nextTick()
    expect(conversion.isPending.value).toBe(false)
    expect(conversion.hasFailed.value).toBe(false)
    expect(conversion.preview.value).toMatch(/^blob:/)
    expect(conversion.size.value).toBe(3)
  },
)
