import './assets/main.css'

import '@cortex-js/compute-engine'
import 'mathlive'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { MathfieldElement } from 'mathlive'

MathfieldElement.fontsDirectory = import.meta.env.DEV
  ? '/node_modules/mathlive/fonts'
  : '/assets/fonts'

const app = createApp(App)

app.use(createPinia())

app.mount('#app')
