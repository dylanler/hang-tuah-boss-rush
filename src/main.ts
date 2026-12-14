import './style.css'
import * as T from 'three'
import { cam, hero, boss, draw, lighting, canvas, performanceMode, scene, gl, resize, checkFrame } from './view'
import { loading, reveal } from './loading'
import { Duel, counterTime, guardTime, mendCost, staggerMultiplier, type Signal, type Action } from './duel'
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
  call = $('#call'),
  response = $('#response span'),
  mendHint = $('#response strong'),
  mendLabel = $('[data-move="parry"] small'),
  guard = $('#guard'),
  timing = $('#timing i'),
  subtitle = $('#enemy .title'),
  originalTitle = subtitle.textContent!,
  touchSlash = $('[data-move="slash"]'),
  touchParry = $('[data-move="parry"]'),
  phase = $('#phase'),
  sound = $('#sound')
const health = $('#health'),
  stamina = $('#stamina'),
  spirit = $('#spirit'),
  enemyHp = $('#boss-hp'),
  pressureLabel = $('#pressure span'),
  pressureValue = $('#pressure span:last-child'),
  posture = $('#posture'),
  postureFill = $('#posture i')
const stick = $('#stick'),
  knob = $('#stick i')
mendHint.textContent = 'Parry · Mend −' + mendCost + ' Spirit'
const labels: Partial<Record<Signal, string>> = {
  balas: 'Balas',
  mend: 'Pulih  •  Health restored',
  ultimate: 'Keris Spirit',
  empty: 'Spirit not yet full',
  tired: 'Stamina depleted',
}
let messageTime = 0,
  message = '',
  dialogueTime = 0,
  paused = false,
  ready = false,
  held = false,
  slashPointer = -1,
  worldTime = 0.6
let duel = new Duel(signal)
let jx = 0,
  jy = 0,
  touchId = -1
let last = 0
function speak(line: string, seconds: number) {
  subtitle.textContent = line
  dialogueTime = seconds
}
function signal(key: Signal, position: T.Vector3) {
  audio.cue(key)
  fx.trigger(key, position)
  if (key === 'parry' && duel.parries === 1) speak('“Masih setia?”  ·  Still loyal?', 2.4)
  if (key === 'rage') speak('“Bangkit, Ledang!”  ·  Rise, Ledang!', 3.3)
  if (key === 'victory') speak('“Cukuplah…”  ·  Enough…', 4)
  if (key === 'defeat') speak('“Ampuni aku.”  ·  Forgive me.', 4)
  if (key === 'draw' || key === 'rage') messageTime = 0
  const text = labels[key]
  if (text && (!['empty', 'tired'].includes(key) || messageTime <= 0)) {
    message = text
    messageTime = key === 'empty' ? 1.2 : 0.86
  }
}
function release() {
  keys.clear()
  held = false
  slashPointer = -1
  jx = jy = 0
  touchId = -1
  knob.style.transform = ''
}
function showMenu(pause: boolean) {
  const win = duel.state === 'victory'
  overlay.hidden = false
  $('#overlay h1').textContent = pause ? 'Paused' : win ? 'Warden vanquished' : 'You fell'
  $('#overlay p').textContent = pause
    ? 'Parry when the arc turns gold. Tap Slash to counter with Balas, or Parry again to mend 12 health for ' +
      mendCost +
      ' Spirit. Break posture for stronger hits. Dodge fire waves and leave the runes.'
    : win
      ? 'The embers fade. Tuah lowers his keris and carries the Warden’s last words down Gunung Ledang.'
      : 'Parry on the gold flash, then tap Slash for Balas. If wounded, tap Parry again instead to mend.'
  if (!pause)
    $('#overlay p').textContent += '  ·  Parries ' + duel.parries + '  ·  Balas ' + duel.counters
  resume.textContent = pause ? 'Resume' : win ? 'Duel again' : 'Try again'
  restart.hidden = !pause
  release()
  if (pause) audio.pause()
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
  audio.resume()
}
function reset() {
  audio.reset()
  duel = new Duel(signal)
  release()
  unpause()
  fx.shake = 0
  fx.pain = 0
  fx.flare.intensity = 0
  fx.blossom.material.uniforms.age.value = 1
  pullback = 0
  speak(originalTitle, 0)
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
  if (!ready || paused || !overlay.hidden || document.hidden) return false
  if (duel.state === 'waiting') {
    audio.start()
    duel.start()
    speak('“Undur, Tuah.”  ·  Turn back, Tuah.', 2)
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
  if (e.code === 'KeyM' && overlay.hidden && ready) {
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
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (duel.state === 'fighting' && !paused) pause()
    else audio.pause()
  } else if (ready && !paused) {
    last = performance.now()
    audio.resume()
  }
})
// Mouse events also fire for a second button pressed while a slash is held.
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    command('slash')
    held = true
  } else if (e.button === 2) command('parry')
})
for (const button of document.querySelectorAll<HTMLElement>('[data-move]')) {
  button.addEventListener('pointerdown', (e) => {
    const action = button.dataset.move as Action
    command(action)
    if (action === 'slash') {
      slashPointer = e.pointerId
      button.setPointerCapture(e.pointerId)
    }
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
  } else if (e.pointerId === slashPointer) slashPointer = -1
}
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) held = false
})
window.addEventListener('pointerup', up)
window.addEventListener('pointerup', () => audio.unlock())
window.addEventListener('pointercancel', up)
function controls() {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS')) + jy
  const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + jx
  const { axis, move } = duel
  move.set(axis.x * forward - axis.z * right, 0, axis.z * forward + axis.x * right).clampLength(0, 1)
  // Holding the combo button never chooses a riposte on the player's behalf.
  if ((held || slashPointer !== -1) && !duel.counter && !duel.queued && duel.player.pose === 'idle')
    duel.input('slash')
}

const startAngle = Math.atan2(2.93, 5.7)
const cameraTarget = new T.Vector3()
const mace = new T.Vector3()
let yaw = 0,
  pullback = 0,
  engage = 0,
  lookUp = 0
function camera(dt: number) {
  const { player, axis, distance, state } = duel
  const idle = state === 'waiting'
  const fit = clamp((cam.aspect - 0.45) / 1.03)
  const closeness = 1 - T.MathUtils.smoothstep(distance, 1.56, 6.4)
  engage = idle ? 0 : T.MathUtils.damp(engage, closeness, 7, dt)
  const reveal = duel.enemy.pose === 'rage' ? Math.sin(duel.enemy.t * Math.PI) : 0
  const offset =
    T.MathUtils.lerp(0.157, startAngle, fit) + engage * T.MathUtils.lerp(0.31, 0.77, fit) - 0.23 * fit * reveal
  const to = Math.atan2(axis.x, -axis.z) - offset
  const diff = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw))
  yaw = idle ? to : yaw + diff * (1 - Math.exp(-13 * dt))
  // Follow the head of the mace as it crosses Tuah's plane. Ease back in
  // slowly so the framing stays steady through hit stop and the riposte.
  const front = (mace.z - player.pos.z) * Math.cos(yaw) - (mace.x - player.pos.x) * Math.sin(yaw)
  const crowd = closeness * T.MathUtils.smoothstep(front, -1.1, 0.65)
  const clash = duel.counter > 0 || player.pose === 'balas'
  const space = Math.max(crowd, clash ? 0.7 : 0)
  pullback = idle ? 0 : T.MathUtils.damp(pullback, space, space > pullback ? 13 : 4, dt)
  const depth =
    4.95 + engage * (2.19 + fit * 0.33) + (1 - fit) * 1.89 + Math.max(distance - 7, 0) * 0.18 + pullback * 0.81
  const x = (0.58 + fit * 0.85) * (1 - 0.33 * engage)
  const height = 1.46 + engage * 1.11 + (1 - fit) * 0.54 + pullback * 0.17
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
  cam.rotation.set(lookUp - 0.06 - (0.055 + 0.028 * fit) * engage - 0.056 * (1 - fit), -yaw, 0, 'YXZ')
  cam.fov = 44 + lookUp * 90 + engage * 6.5 + (1 - fit) * 4
  cam.updateProjectionMatrix()
}
function tell(title: string, hint = '', fraction = 0, kind = '') {
  if (call.textContent !== title) call.textContent = title
  if (response.textContent !== hint) response.textContent = hint
  if (feedback.className !== kind) feedback.className = kind
  timing.style.transform = 'scaleX(' + clamp(fraction) + ')'
  feedback.style.opacity = '1'
}
function telegraph() {
  const { enemy, counter, incoming, canMend } = duel
  const locked = !!incoming && enemy.untilHit <= guardTime
  const threatened = locked && duel.inSector(incoming)
  touchSlash.classList.toggle('lit', counter > 0)
  touchParry.classList.toggle('lit', canMend || threatened)
  touchParry.classList.toggle('mend', canMend)
  guard.classList.toggle('mend', canMend)
  if (mendHint.hidden === canMend) mendHint.hidden = mendLabel.hidden = !canMend
  if (duel.state !== 'fighting') return tell('')
  if (counter > 0) {
    const options = canMend ? 'Slash · Balas' : 'Tap Slash for Balas'
    return tell('Perfect parry', options, counter / counterTime, 'gold')
  }
  if (incoming) {
    const title = incoming === 'slam' ? 'Overhead' : 'Wide sweep'
    if (locked && !threatened) return tell(title, 'Clear')
    return tell(
      title,
      locked ? 'Parry now' : 'Parry on gold',
      1 - enemy.t / enemy.hit,
      locked ? 'gold' : 'wind',
    )
  }
  if (enemy.pose === 'rage' && !enemy.fired)
    return tell('Cinder awakened', 'Dodge the wave', 1 - enemy.t / enemy.hit, 'fire')
  if (enemy.pose === 'runes' && !enemy.fired)
    return tell('Fire runes', 'Leave the triangles', 1 - enemy.t / enemy.hit, 'fire')
  if (duel.hazards.some((h) => h.kind === 'wave' && !h.hit)) return tell('Fire wave', 'Dodge now')
  if (enemy.pose === 'stagger') {
    const hit = messageTime > 0 && message === labels.balas
    return tell(
      hit ? 'Balas' : 'Posture broken',
      'Strike · ' + staggerMultiplier + '× damage',
      1 - enemy.t,
      'broken',
    )
  }
  tell(message)
  feedback.style.opacity = String(clamp(messageTime * 3.6))
}
function syncHud(dt: number) {
  const { player, enemy } = duel
  health.style.transform = 'scaleX(' + player.hp * 0.01 + ')'
  stamina.style.transform = 'scaleX(' + duel.stamina * 0.01 + ')'
  spirit.style.transform = 'scaleX(' + duel.spirit * 0.01 + ')'
  enemyHp.style.transform = 'scaleX(' + enemy.hp * 0.01 + ')'
  const broken = enemy.pose === 'stagger'
  const label = broken ? 'Broken' : 'Posture'
  const value = broken
    ? (Math.ceil((enemy.duration - enemy.elapsed) * 10) / 10).toFixed(1) + 's'
    : Math.floor(duel.posture) + '%'
  if (pressureLabel.textContent !== label) pressureLabel.textContent = label
  if (pressureValue.textContent !== value) pressureValue.textContent = value
  posture.classList.toggle('broken', broken)
  posture.classList.toggle('strained', !broken && duel.posture >= 75)
  postureFill.style.transform = 'scaleX(' + duel.posture * 0.01 + ')'
  $('#vitals').classList.toggle('charged', duel.spirit >= 100)
  const phaseName = enemy.phase === 2 ? 'Phase II' : ''
  if (phase.textContent !== phaseName) phase.textContent = phaseName
  $('#damage').style.opacity = String(fx.pain)
  dialogueTime -= dt
  if (dialogueTime <= 0 && subtitle.textContent !== originalTitle) subtitle.textContent = originalTitle
  messageTime -= dt
  telegraph()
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
  const eclipse =
    enemy.pose === 'rage'
      ? T.MathUtils.smoothstep(enemy.t, 0, enemy.hit)
      : duel.state === 'victory'
        ? 1 - enemy.t
        : Number(rage)
  lighting.rim.intensity = 0.77 + 1.87 * eclipse
  if (rage && enemy.hp > 0 && time > 0) {
    const core = boss.core.getWorldPosition(v(0, 0, 0))
    fx.sparks.create(core, false, 2, 1.3)
  }
  if (player.pose === 'ultimate' && elapsed > 0)
    fx.sparks.create(hero.tip.getWorldPosition(v(0, 0, 0)), true, 3, 2.4)
  boss.tip.getWorldPosition(mace)
  if (enemy.hp > 0 && elapsed > 0) {
    // Sparks break away from the hot stone along the mace head.
    const origin = mace.clone()
    origin.y += 0.49
    fx.sparks.create(origin, false, Math.floor(random() + elapsed * (rage ? 65 : 23)), 2.31)
  }
  fx.update(duel, elapsed, worldTime)
  audio.phase = enemy.phase
  camera(dt)
  syncHud(dt)
  draw(worldTime, eclipse)
  if (duel.endTime > 1.29 && overlay.hidden) showMenu(false)
}
function loop(now: number) {
  requestAnimationFrame(loop)
  if (!ready || paused || document.hidden || !overlay.hidden || gl.isContextLost()) return
  const dt = Math.min(0.105, Math.max(0, (now - last) / 1000))
  last = now
  render(dt)
}
let texturesLoaded = false
function firstFrame() {
  if (!texturesLoaded || gl.isContextLost()) return
  render(0)
  if (!checkFrame()) {
    if (!gl.isContextLost()) loading('The courtyard could not be displayed')
    return
  }
  last = performance.now()
  ready = true
  reveal()
  if (!overlay.hidden) resume.focus({ preventScroll: true })
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  if (duel.state === 'fighting' && !paused) pause()
  release()
  ready = false
  loading('Restoring the courtyard…', 6000)
})
canvas.addEventListener('webglcontextrestored', () => {
  resize()
  firstFrame()
})
// Resizing clears the drawing buffer, even while the simulation is paused.
window.addEventListener('resize', () => {
  if (ready && !overlay.hidden && !gl.isContextLost()) render(0)
})
T.DefaultLoadingManager.onLoad = () => {
  if (texturesLoaded) return
  texturesLoaded = true
  firstFrame()
  requestAnimationFrame(loop)
}
