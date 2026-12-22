<script setup lang="ts">
import { HDR_MODE } from 'hdr-png'
import { computed, ref, useTemplateRef, onUnmounted } from 'vue'
import { DEFAULT_PEAK, PQ_MAX, REFERENCE_WHITE } from '../../src/constants'
import ImagePreview from './components/ImagePreview.vue'
import { useConversion } from './composables/useConversion'

const { file, source, preview, isPending, size, mode, peak, hasFailed } =
  useConversion()

const output = computed(() => (isPending.value ? '' : preview.value))
const input = useTemplateRef('input')

const name = computed(() => file.value?.name ?? 'alpenglow.webp')
const display = matchMedia('(dynamic-range: high)')
const supportsHdr = ref(display.matches)

function updateDisplay() {
  supportsHdr.value = display.matches
}

display.addEventListener('change', updateDisplay)

function selectFile() {
  const picker = input.value

  if (picker?.files?.[0]) {
    file.value = picker.files[0]
    picker.value = ''
  }
}

function drop(event: DragEvent) {
  const image = event.dataTransfer?.files[0]

  if (image) {
    file.value = image
  }
}

function reset() {
  mode.value = HDR_MODE.CONVERT
  peak.value = DEFAULT_PEAK
}

function updatePeak(event: Event) {
  const field = event.target as HTMLInputElement
  const value = field.valueAsNumber

  peak.value = Number.isFinite(value)
    ? Math.max(REFERENCE_WHITE, Math.min(PQ_MAX, Math.round(value)))
    : DEFAULT_PEAK
  field.value = String(peak.value)
}

const PEAK_RATIO = PQ_MAX / REFERENCE_WHITE

const slider = computed({
  get() {
    return (100 * Math.log(peak.value / REFERENCE_WHITE)) / Math.log(PEAK_RATIO)
  },
  set(value: number) {
    peak.value = Math.round(REFERENCE_WHITE * PEAK_RATIO ** (value / 100))
  },
})

onUnmounted(() => {
  display.removeEventListener('change', updateDisplay)
})
</script>

<template>
  <header class="border-b border-#26272f">
    <nav class="frame-width flex items-center h-16 md:h-20">
      <img
        class="mr-2 w-7 sm:mr-2.5 sm:w-9"
        src="/favicon.svg"
        alt=""
        width="36"
        height="32"
      />
      <strong class="text-lg sm:text-xl tracking-tight">hdr-png</strong
      ><span class="mx-2 sm:mx-4 text-xl text-#51515e">/</span>
      <h1 class="sm:text-base font-medium text-#c3c4cf">Playground</h1>
      <a
        href="https://github.com/ntnyq/hdr-png#readme"
        class="action ml-auto text-#cacbd4"
        aria-label="Documentation"
        ><i class="i-lucide-book-open" /><span class="hidden md:block"
          >Docs</span
        ></a
      >
      <a
        href="https://github.com/ntnyq/hdr-png"
        class="action ml-4 md:ml-7 text-#cacbd4"
        aria-label="GitHub"
        ><i class="i-lucide-github" /><span class="hidden md:block"
          >GitHub</span
        ></a
      >
    </nav>
  </header>
  <main
    class="frame-width grid grid-cols-1 gap-4 my-6 lg:grid-cols-[minmax(0,1fr)_auto] md:my-10 xl:my-14 xl:gap-6"
    @dragover.prevent
    @drop.prevent="drop"
  >
    <section class="surface">
      <div class="bar flex gap-2 sm:gap-3 font-medium text-sm">
        <i class="i-lucide-image flex-none text-muted" />
        <span class="truncate">{{ name }}</span>
        <button
          v-if="file"
          class="action"
          aria-label="Restore sample"
          title="Restore sample"
          @click="file = undefined"
        >
          <i class="i-lucide-x" />
        </button>
        <input
          ref="input"
          hidden
          type="file"
          accept="image/*"
          @change="selectFile"
        />
        <button
          class="action control ml-auto flex-none p-2 sm:px-3.5"
          @click="input?.click()"
        >
          <i class="i-lucide-upload" />Open image
        </button>
      </div>
      <ImagePreview
        :source="source"
        :preview="preview"
        :is-pending="isPending"
        :has-failed="hasFailed"
      />
    </section>
    <aside class="surface lg:w-76 xl:w-84 px-5 pb-5 md:px-6 md:pb-6">
      <div
        class="bar flex justify-between -mx-5 px-5 md:-mx-6 border-b border-line"
      >
        <h2 class="row-center text-base font-semibold">
          <i class="i-lucide-sliders-horizontal text-accent" />Settings
        </h2>
        <button
          class="action group text-sm text-muted hover:text-white"
          @click="reset"
        >
          <i
            class="i-lucide-rotate-ccw motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-rotate-45"
          />Reset
        </button>
      </div>
      <h3 class="mt-6 mb-3.5 font-medium">Conversion mode</h3>
      <div class="switch">
        <button
          v-for="value in HDR_MODE"
          :key="value"
          class="switch-option flex-1 capitalize aria-pressed:bg-#393350 aria-pressed:text-#d2caff"
          :aria-pressed="mode === value"
          @click="mode = value"
        >
          {{ value }}
        </button>
      </div>
      <p class="mt-3 lg:min-h-10 text-pretty text-sm text-muted">
        {{
          mode === HDR_MODE.CONVERT
            ? 'Map SDR colors to HDR and boost highlights.'
            : 'Apply the HDR profile without changing pixel values. Highlights may clip.'
        }}
      </p>
      <fieldset
        class="my-6 min-w-0 pb-6 border-b border-line disabled:opacity-45 motion-safe:transition-opacity motion-safe:duration-200"
        :disabled="mode === HDR_MODE.ASSIGN"
      >
        <div class="flex items-center justify-between">
          <label
            class="font-medium"
            for="peak"
            >Peak brightness</label
          >
          <div
            class="control px-2.5 py-1.5 text-muted motion-safe:transition-colors focus-within:border-accent"
          >
            <input
              id="peak"
              class="w-12 bg-transparent text-white text-right [appearance:textfield]"
              type="number"
              :min="REFERENCE_WHITE"
              :max="PQ_MAX"
              :value="peak"
              @change="updatePeak"
            />
            nits
          </div>
        </div>
        <input
          v-model.number="slider"
          class="brightness appearance-none w-full h-1.5 mt-5 mb-2.5 rounded-full cursor-pointer accent-accent"
          type="range"
          step="0.01"
          aria-label="Peak brightness in nits"
          :aria-valuetext="peak + ' nits'"
          :style="{ '--level': slider + '%' }"
        />
        <div class="flex justify-between text-xs text-muted">
          <span>{{ REFERENCE_WHITE.toLocaleString('en-US') }}</span>
          <span>{{ PQ_MAX.toLocaleString('en-US') }}</span>
        </div>
      </fieldset>
      <div>
        <h3 class="mb-3.5 font-medium">Output</h3>
        <dl class="grid grid-cols-[auto_auto] gap-3 text-sm pb-6">
          <dt class="text-muted">Format</dt>
          <dd class="text-right">PNG · 8-bit RGBA</dd>
          <dt class="text-muted">Color profile</dt>
          <dd class="text-right">Rec. 2100 PQ</dd>
          <dt class="text-muted">File size</dt>
          <dd class="text-right">
            {{ output ? (size / 1e6).toFixed(2) + ' MB' : '—' }}
          </dd>
        </dl>
      </div>
      <a
        class="action group mt-auto bg-accent text-#18152b rounded-lg h-12 font-semibold aria-disabled:opacity-55 aria-disabled:cursor-wait"
        :href="output || undefined"
        :aria-disabled="!output"
        :download="name.replace(/\.[^.]+$/, '') + '-hdr.png'"
        ><i
          class="i-lucide-download motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5"
        />Download HDR PNG</a
      >
    </aside>
    <footer
      class="col-span-full flex flex-wrap gap-3 items-center justify-between px-1 text-sm text-muted"
    >
      <span class="row-center"
        ><i class="i-lucide-shield-check" />Images stay in your browser</span
      >
      <span class="row-center"
        ><i class="i-lucide-monitor" />{{
          supportsHdr ? 'HDR display detected' : 'SDR display detected'
        }}</span
      >
    </footer>
  </main>
</template>
