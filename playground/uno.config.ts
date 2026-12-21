import { defineConfig, presetIcons, presetWebFonts, presetWind4 } from 'unocss'

export default defineConfig({
  presets: [
    presetWind4({
      preflights: {
        reset: false,
      },
    }),
    presetWebFonts({
      fonts: {
        sans: {
          name: 'Inter',
          weights: ['400..700'],
        },
      },
      provider: 'google',
    }),
    presetIcons({
      autoInstall: true,
      scale: 1.2,
    }),
  ],
  shortcuts: {
    action:
      'row-center cursor-pointer whitespace-nowrap font-medium transition duration-150 ease-out hover:brightness-115 motion-safe:active:scale-95 motion-reduce:transition-none',
    bar: 'flex-none items-center h-16 px-3.5 md:h-18 md:px-6',
    control: 'bg-#272830 border border-#3b3c46 rounded-lg text-sm',
    'frame-width': 'w-92% max-w-screen-xl mx-auto',
    'image-layer': 'absolute inset-0 size-full object-contain',
    'image-tag':
      'absolute top-4 bg-#0c0c18a8 border border-white/20 rounded-md px-2.5 py-1.5 text-xs font-semibold tracking-wide',
    'row-center': 'flex items-center justify-center gap-2',
    surface:
      'flex flex-col overflow-hidden bg-panel border border-line rounded-2xl',
    switch: 'flex bg-#101117 border border-#2c2d36 rounded-xl p-1 gap-1',
    'switch-option':
      'action rounded-md text-sm py-2 px-3 md:px-4 text-muted hover:text-white aria-pressed:shadow-sm',
  },
  theme: {
    colors: {
      accent: '#b7abff',
      line: '#303139',
      muted: '#a3a5b3',
      panel: '#191a21',
    },
  },
})
