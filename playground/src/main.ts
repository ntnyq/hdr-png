/* oxlint-disable import/no-unassigned-import -- Vite loads global styles through side-effect imports. */
import '@unocss/reset/tailwind.css'
import 'virtual:uno.css'
import './assets/style.css'
import { createApp } from 'vue'
import App from './App.vue'

const app = createApp(App)

app.mount('#app')
