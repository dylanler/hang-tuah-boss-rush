import './style.css'
import * as T from 'three'
import { cam, hero, boss, draw, lighting, canvas, performanceMode, scene } from './view'
import { Duel, type Signal, type Action } from './duel'
import { Effects } from './effects'
import { Score } from './sound'
import { clamp, random, v } from './art'

const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!
const audio = new Score(),
  fx = new Effects(scene)
const keys = new Set<string>()
const overlay = $('#overlay'),
  resume = $('#continue'),
  restart = $('#restart')
const feedback = $('#feedback'),
  phase = $('#phase'),
  sound = $('#sound')
const health = $('#health'),
  stamina = $('#stamina'),
  spirit = $('#spirit'),
  enemyHp = $('#boss-hp'),
  posture = $('#posture i')
const stick = $('#stick'),
  knob = $('#stick i')
const labels: Partial<Record<Signal, string>> = {
  parry: 'Perfect parry',
  stagger: 'Posture broken',
  rage: 'Phase II  •  Cinder awakened',
  ultimate: 'Keris Spirit',
  empty: 'Spirit not yet full',
  tired: 'Stamina depleted',
}
let messageTime = 0,
  paused = false,
  ready = false,
  held = false,
  worldTime = 0.6
let duel = new Duel(signal)
let jx = 0,
  jy = 0,
  touchId = -1
let last = 0
function signal(key: Signal, position: T.Vector3) {
  audio.cue(key)
  fx.trigger(key, position)
  const text = labels[key]
  if (text && (!['empty', 'tired'].includes(key) || messageTime <= 0)) {
    feedback.textContent = text
    messageTime = key === 'rage' ? 1.98 : key === 'empty' ? 1.2 : 0.86
  }
}
function release() {
  keys.clear()
  held = false
  jx = jy = 0
  touchId = -1
  knob.style.transform = ''
}
function showMenu(pause: boolean) {
  const win = duel.state === 'victory'
  overlay.hidden = false
  $('#overlay h1').textContent = pause ? 'Paused' : win ? 'Warden vanquished' : 'You fell'
  $('#overlay p').textContent = pause
    ? 'Strike and parry to charge Keris Spirit. Break the Warden’s posture for stronger hits. Roll through fire waves and escape the triangular runes.'
    : win
      ? 'The flames of Gunung Ledang yield to the Keris Taming Sari.'
      : 'Parry as the mace descends or dodge through the blow. Let your stamina recover between combos.'
  resume.textContent = pause ? 'Resume' : win ? 'Duel again' : 'Try again'
  restart.hidden = !pause
  release()
  audio.playing = false
  if (pause) void audio.ctx?.suspend()
  resume.focus({ preventScroll: true })
}
function pause() {
  if (!ready || duel.state === 'victory' || duel.state === 'defeat') return
  if (paused) {
    unpause()
    return
  }
  paused = true
  showMenu(true)
}
function unpause() {
  overlay.hidden = true
  paused = false
  last = performance.now()
  audio.awaken()
}
function reset() {
  duel = new Duel(signal)
  release()
  unpause()
  fx.shake = 0
  fx.pain = 0
  fx.flare.intensity = 0
  messageTime = 0
  fx.sparks.pool.forEach((q) => (q.life = 0))
  performanceMode(false)
}
function toggleSound() {
  audio.toggle()
  sound.classList.toggle('muted', audio.muted)
  const text = audio.muted ? 'Enable audio' : 'Mute audio'
  sound.setAttribute('aria-label', text)
  sound.title = text + ' (M)'
}
resume.onclick = () => (paused ? unpause() : reset())
restart.onclick = reset
sound.onclick = toggleSound
$('#pause').onclick = pause
function activate() {
  if (!ready || paused || !overlay.hidden) return false
  if (duel.state === 'waiting') {
    audio.awaken()
    duel.start()
    performanceMode(true)
  }
  return duel.state === 'fighting'
}
function command(action: Action) {
  if (activate()) duel.input(action)
}
const actions: Record<string, Action> = {
  ShiftLeft: 'roll',
  ShiftRight: 'roll',
  KeyQ: 'ultimate',
  KeyE: 'ultimate',
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    pause()
    return
  }
  if (e.code === 'KeyM' && overlay.hidden) {
    toggleSound()
    return
  }
  if (e.code in actions) command(actions[e.code])
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) && activate()) keys.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('contextmenu', (e) => e.preventDefault())
window.addEventListener('blur', () => {
  release()
  if (duel.state === 'fighting' && !paused) pause()
})
// Mouse events also fire for a second button pressed while a slash is held.
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    command('slash')
    held = true
  } else if (e.button === 2) command('parry')
})
for (const button of document.querySelectorAll<HTMLElement>('[data-move]')) {
  button.addEventListener('pointerdown', () => {
    const action = button.dataset.move as Action
    command(action)
    if (action === 'slash') held = true
  })
}
function drag(e: PointerEvent) {
  if (e.pointerId !== touchId) return
  const b = stick.getBoundingClientRect()
  const x = ((e.clientX - b.left) / b.width) * 2 - 1,
    y = ((e.clientY - b.top) / b.height) * 2 - 1
  const magnitude = Math.max(1, Math.hypot(x, y))
  jx = x / magnitude
  jy = -y / magnitude
  knob.style.transform = 'translate(' + jx * 77 + '%,' + -jy * 77 + '%)'
}
stick.addEventListener('pointerdown', (e) => {
  if (!activate()) return
  touchId = e.pointerId
  stick.setPointerCapture(touchId)
  drag(e)
})
stick.addEventListener('pointermove', drag)
function up(e: PointerEvent) {
  if (touchId === e.pointerId) {
    touchId = -1
    jx = jy = 0
    knob.style.transform = ''
  } else if (!e.button) held = false
}
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) held = false
})
window.addEventListener('pointerup', up)
window.addEventListener('pointercancel', up)
function controls() {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS')) + jy
  const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + jx
  const { axis, move } = duel
  move.set(axis.x * forward - axis.z * right, 0, axis.z * forward + axis.x * right).clampLength(0, 1)
  if (held && !duel.queued && duel.player.pose === 'idle') duel.input('slash')
}

const startAngle = Math.atan2(2.93, 5.7)
const cameraTarget = new T.Vector3()
let yaw = 0,
  engage = 0,
  lookUp = 0
function camera(dt: number) {
  const { player, axis, distance, state } = duel
  const idle = state === 'waiting'
  const fit = clamp((cam.aspect - 0.45) / 1.03)
  const closeness = 1 - T.MathUtils.smoothstep(distance, 1.56, 6.4)
  engage = idle ? 0 : T.MathUtils.damp(engage, closeness, 7, dt)
  const offset = T.MathUtils.lerp(0.157, startAngle, fit) + engage * T.MathUtils.lerp(0.19, 0.555, fit)
  const to = Math.atan2(axis.x, -axis.z) - offset
  const diff = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw))
  yaw = idle ? to : yaw + diff * (1 - Math.exp(-13 * dt))
  const depth = 4.95 + engage * 2.19 + (1 - fit) * 1.89 + Math.max(distance - 7, 0) * 0.18
  const x = (0.58 + fit * 0.85) * (1 - 0.33 * engage)
  const height = 1.46 + engage * 1.11 + (1 - fit) * 0.54
  cameraTarget.set(
    player.pos.x - depth * Math.sin(yaw) + x * Math.cos(yaw),
    height,
    player.pos.z + depth * Math.cos(yaw) + x * Math.sin(yaw),
  )
  if (idle) cam.position.copy(cameraTarget)
  else cam.position.lerp(cameraTarget, 1 - Math.exp(-17 * dt))
  cam.position.x += fx.shake * (random() - 0.5)
  cam.position.y += fx.shake * (random() - 0.5)
  const b = duel.enemy
  const lifting = ['slam', 'runes', 'rage'].includes(b.pose) && b.t < b.hit
  lookUp = idle ? 0 : T.MathUtils.damp(lookUp, lifting ? 0.057 : 0, 6, dt)
  cam.rotation.set(lookUp - 0.06 - 0.055 * engage - 0.056 * (1 - fit), -yaw, 0, 'YXZ')
  cam.fov = 44 + lookUp * 90 + engage * 6.5 + (1 - fit) * 4
  cam.updateProjectionMatrix()
}
function syncHud(dt: number) {
  const { player, enemy } = duel
  health.style.transform = 'scaleX(' + player.hp * 0.01 + ')'
  stamina.style.transform = 'scaleX(' + duel.stamina * 0.01 + ')'
  spirit.style.transform = 'scaleX(' + duel.spirit * 0.01 + ')'
  enemyHp.style.transform = 'scaleX(' + enemy.hp * 0.01 + ')'
  posture.style.transform = 'scaleX(' + duel.posture * 0.01 + ')'
  $('#vitals').classList.toggle('charged', duel.spirit >= 100)
  const phaseName = enemy.phase === 2 ? 'Phase II' : ''
  if (phase.textContent !== phaseName) phase.textContent = phaseName
  $('#damage').style.opacity = String(fx.pain)
  messageTime -= dt
  feedback.style.opacity = String(clamp(messageTime * 3.6))
}
function render(dt: number) {
  const { player, enemy } = duel
  controls()
  const time = duel.update(dt)
  const elapsed = duel.state === 'waiting' ? dt : time
  worldTime += elapsed
  hero.root.position.copy(player.pos)
  boss.root.position.copy(enemy.pos)
  hero.root.rotation.y = player.pose === 'roll' ? Math.atan2(duel.roll.x, duel.roll.z) : player.angle
  boss.root.rotation.y = enemy.angle
  hero.pose(player, worldTime)
  boss.pose(enemy, worldTime)
  const rage = enemy.phase === 2
  lighting.rim.intensity = rage ? 2.64 : 0.77
  if (rage && enemy.hp > 0 && time > 0) {
    const core = boss.core.getWorldPosition(v(0, 0, 0))
    fx.sparks.create(core, false, 2, 1.3)
  }
  if (player.pose === 'ultimate') fx.sparks.create(hero.tip.getWorldPosition(v(0, 0, 0)), true, 5, 2.4)
  if (enemy.hp > 0 && elapsed > 0) {
    // Sparks break away from the hot stone along the mace head.
    const origin = boss.tip.getWorldPosition(v(0, 0, 0))
    origin.y += 0.49
    fx.sparks.create(origin, false, Math.floor(random() + elapsed * (rage ? 65 : 23)), 2.31)
  }
  fx.update(duel, elapsed, worldTime)
  audio.phase = enemy.phase
  audio.playing = duel.state === 'fighting'
  camera(dt)
  syncHud(dt)
  draw(worldTime, rage)
  if (duel.endTime > 1.29 && overlay.hidden) showMenu(false)
}
function loop(now: number) {
  requestAnimationFrame(loop)
  if (paused || document.hidden || !overlay.hidden) return
  const dt = Math.min(0.105, Math.max(0, (now - last) / 1000))
  last = now
  render(dt)
}
T.DefaultLoadingManager.onLoad = () => {
  render(0)
  ready = true
  $('#loading').classList.add('loaded')
  requestAnimationFrame(loop)
}
