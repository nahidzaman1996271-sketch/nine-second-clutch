import './style.css'
import { Game } from './game'

const booth = new URLSearchParams(location.search).has('booth')
new Game(booth).start()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // Offline play is an extra. The game still works online without it.
  })
}
