import { hydrate, mount } from 'svelte'
import '@fontsource-variable/nunito'
import App from './App.svelte'
import { initLocale } from './i18n/locale.svelte'
import './app.css'

initLocale()
const target = document.getElementById('app')!
target.hidden = false
if (target.hasChildNodes()) hydrate(App, { target })
else mount(App, { target })
