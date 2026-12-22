<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

const props = defineProps<{
  source: string
  preview: string
  isPending: boolean
  hasFailed: boolean
}>()

const VIEW_TYPE = {
  SDR: 'SDR',
  COMPARE: 'Compare',
  HDR: 'HDR',
} as const

type ViewType = (typeof VIEW_TYPE)[keyof typeof VIEW_TYPE]

const frameRef = useTemplateRef('frameRef')

const position = ref(50)
const view = ref<ViewType>(VIEW_TYPE.COMPARE)
const dimensions = ref('')

const isComparing = computed(() => view.value === VIEW_TYPE.COMPARE)
const split = computed(() => {
  if (!props.preview || view.value === VIEW_TYPE.SDR) {
    return 100
  }

  return isComparing.value ? position.value : 0
})

function measure(event: Event) {
  const image = event.target as HTMLImageElement

  dimensions.value = `${image.naturalWidth} × ${image.naturalHeight}`
}

function fullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen()
  } else {
    frameRef.value?.requestFullscreen()
  }
}

const canExpand = document.fullscreenEnabled
</script>

<template>
  <div
    ref="frameRef"
    class="flex flex-auto flex-col bg-panel [&:fullscreen>div:first-child]:flex-auto"
  >
    <div
      class="relative transition-none flex-none lg:flex-auto aspect-video w-full bg-#0a0b10 overflow-hidden"
      :class="{ comparison: preview }"
      :style="{
        '--split': split + '%',
      }"
    >
      <img
        class="image-layer"
        :src="source"
        alt="Original SDR"
        :aria-hidden="!!preview && view === VIEW_TYPE.HDR"
        @load="measure"
        @error="dimensions = ''"
        style="clip-path: inset(0 calc(100% - var(--split)) 0 0)"
      />
      <img
        v-if="preview"
        class="image-layer"
        :src="preview"
        alt="Converted HDR PNG"
        :aria-hidden="view === VIEW_TYPE.SDR"
        style="clip-path: inset(0 0 0 var(--split))"
      />
      <template v-if="preview">
        <b
          aria-hidden="true"
          class="image-tag left-4 motion-safe:transition-opacity"
          :class="{ 'opacity-0': !isComparing }"
          >SDR</b
        >
        <b
          aria-hidden="true"
          class="image-tag right-4 motion-safe:transition-opacity"
          :class="{ 'opacity-0': !isComparing }"
          >HDR</b
        >
        <input
          v-if="isComparing"
          v-model.number="position"
          type="range"
          aria-label="Compare SDR and HDR"
          class="peer image-layer z-1 cursor-ew-resize opacity-0"
        />
        <span
          :class="{ 'opacity-0': !isComparing }"
          class="motion-safe:transition-opacity pointer-events-none absolute inset-y-0 left-[var(--split)] w-0.5 -translate-x-1/2 bg-white shadow-md row-center peer-focus-visible:[&>span]:ring-4"
        >
          <span
            class="row-center flex-none size-10 rounded-full motion-safe:transition-transform motion-safe:[.peer:active~span>&]:scale-110 bg-white text-panel shadow-lg"
          >
            <i class="i-lucide-chevrons-left-right text-lg" />
          </span>
        </span>
      </template>
      <Transition
        enter-active-class="motion-safe:transition-opacity motion-safe:duration-150"
        leave-active-class="motion-safe:transition-opacity motion-safe:duration-150"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
      >
        <span
          v-if="isPending || hasFailed"
          role="status"
          class="image-tag row-center left-1/2 -translate-x-1/2 text-center pointer-events-none"
        >
          <i
            v-if="isPending"
            class="i-lucide-loader-circle motion-safe:animate-spin"
          />
          {{
            hasFailed
              ? 'Conversion failed. Try another image or a browser with OffscreenCanvas support.'
              : 'Converting…'
          }}
        </span>
      </Transition>
    </div>
    <div
      class="flex items-center flex-none justify-between h-16 px-3.5 md:grid md:grid-cols-[1fr_auto_1fr] md:h-20 md:px-6"
    >
      <span class="hidden lg:flex items-center gap-2 text-sm text-muted"
        ><i class="i-lucide-scan" />{{ dimensions }}</span
      >
      <div class="switch flex-none md:col-start-2">
        <button
          v-for="item in VIEW_TYPE"
          :key="item"
          class="switch-option lt-sm:px-1.5 aria-pressed:bg-#33343f aria-pressed:text-white"
          :aria-pressed="view === item"
          @click="view = item"
        >
          <i
            v-if="item === VIEW_TYPE.COMPARE"
            class="i-lucide-columns-2"
          />{{ item }}
        </button>
      </div>
      <button
        v-if="canExpand"
        class="action justify-self-end p-1.5 motion-safe:hover:scale-110"
        aria-label="Toggle fullscreen"
        title="Toggle fullscreen"
        @click="fullscreen"
      >
        <i class="i-lucide-maximize" />
      </button>
    </div>
  </div>
</template>
