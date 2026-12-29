import { createRoot } from 'react-dom/client'
import App from './App'
import { Capacitor } from '@capacitor/core'
import './style.css'

createRoot(document.getElementById('root')!).render(<App/>)
if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('./sw.js').catch(() => {
    console.warn('Offline cache could not be installed.')
  }) })
}
