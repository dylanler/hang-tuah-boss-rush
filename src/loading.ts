const splash = document.querySelector<HTMLElement>('#loading')!
const caption = splash.querySelector('small')!
const retry = document.querySelector<HTMLButtonElement>('#retry')!
const hud = document.querySelector<HTMLElement>('#hud')!
const overlay = document.querySelector<HTMLElement>('#overlay')!
let timeout: number

retry.onclick = () => location.reload()

export function loading(message: string, delay = 0) {
  window.clearTimeout(timeout)
  hud.inert = overlay.inert = true
  splash.classList.remove('loaded')
  caption.textContent = message
  retry.hidden = delay > 0
  if (delay) timeout = window.setTimeout(() => (retry.hidden = false), delay)
}

export function reveal() {
  window.clearTimeout(timeout)
  hud.inert = overlay.inert = false
  splash.classList.add('loaded')
}

loading(caption.textContent!, 15000)
