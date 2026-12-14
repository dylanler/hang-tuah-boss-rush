import { Vector3, MathUtils } from 'three'
import type { Motion, Pose } from './fighters'
const vec = (x = 0, z = 0) => new Vector3(x, 0, z)
const saturate = (n: number) => MathUtils.clamp(n, 0, 1)
export type Action = 'slash' | 'parry' | 'roll' | 'ultimate'
export type Signal =
  | 'hit'
  | 'slash'
  | 'parry'
  | 'beat'
  | 'draw'
  | 'balas'
  | 'mend'
  | 'dodge'
  | 'damaged'
  | 'warn'
  | 'slam'
  | 'sweep'
  | 'stagger'
  | 'rage'
  | 'ultimate'
  | 'eruption'
  | 'victory'
  | 'defeat'
  | 'empty'
  | 'tired'
export type State = 'waiting' | 'fighting' | 'victory' | 'defeat'
export type Hazard = {
  kind: 'wave' | 'triangle'
  origin: Vector3
  life: number
  duration: number
  hit: boolean
}
export const insideRune = (x: number, z: number) => z <= 1.35 && z >= Math.abs(x) * Math.sqrt(3) - 2.7
export const blows = {
  slam: { reach: 3.66, cosine: 0.48, damage: 24 },
  sweep: { reach: 4.06, cosine: -0.52, damage: 17 },
}
export const guardTime = 0.258
export const counterTime = 0.64
export const mendCost = 25
export const staggerMultiplier = 1.6
type Attack = keyof typeof blows | 'runes'

class Actor implements Motion {
  angle = 0
  hp = 100
  pose: Pose = 'idle'
  speed = 0
  side = 0
  stride = 0
  t = 0
  combo = 0
  phase = 1
  hit = 0
  duration = 0
  elapsed = 0
  fired = false
  get untilHit() {
    return this.duration * this.hit - this.elapsed
  }
  constructor(public pos: Vector3) {}
  play(pose: Pose, duration: number, hit = 0) {
    Object.assign(this, { pose, duration, hit, t: 0, elapsed: 0, fired: false })
  }
  tick(dt: number) {
    if (this.pose === 'idle') return
    this.elapsed += dt
    this.t = saturate(this.elapsed / this.duration)
    if (this.t >= 1 && this.pose !== 'dead') this.pose = 'idle'
  }
  get impact() {
    if (this.fired || this.t < this.hit || !this.hit) return false
    this.fired = true
    return true
  }
}
export class Duel {
  player = new Actor(vec(-1.43, 3.8))
  enemy = new Actor(vec(1.5, -1.9))
  state: State = 'waiting'
  timer = 0
  stamina = 100
  spirit = 42
  posture = 0
  freeze = 0
  slow = 0
  exhausted = 0
  immunity = 0
  pursuing = 0
  attackIndex = 0
  private previousAttack?: Attack
  private repeat = false
  counter = 0
  parries = 0
  counters = 0
  comboExpiry = 0
  recovery = 0
  endTime = 0
  roll = vec()
  knockback = vec()
  move = vec()
  queued?: { action: Action; life: number }
  hazards: Hazard[] = []
  axis = vec().subVectors(this.enemy.pos, this.player.pos).normalize()
  get distance() {
    return this.enemy.pos.distanceTo(this.player.pos)
  }
  get incoming() {
    const b = this.enemy
    if (b.untilHit <= 0 || this.state !== 'fighting') return
    if (b.pose === 'slam' || b.pose === 'sweep') return b.pose
  }
  get canMend() {
    return this.counter > 0 && this.spirit >= mendCost && this.player.hp < 100
  }
  inSector(mode: keyof typeof blows) {
    const { reach, cosine } = blows[mode]
    const { angle } = this.enemy
    const alignment = -Math.sin(angle) * this.axis.x - Math.cos(angle) * this.axis.z
    return this.distance < reach && alignment > cosine
  }
  constructor(public signal: (kind: Signal, pos: Vector3) => void) {
    this.face()
  }
  face() {
    this.axis.subVectors(this.enemy.pos, this.player.pos).normalize()
    this.player.angle = Math.atan2(this.axis.x, this.axis.z)
    const b = this.enemy
    if (b.pose === 'idle' || b.pose === 'rage' || (this.incoming && b.untilHit > guardTime))
      b.angle = Math.atan2(-this.axis.x, -this.axis.z)
  }
  start() {
    if (this.state === 'waiting') this.state = 'fighting'
  }
  input(action: Action) {
    this.start()
    if (this.state !== 'fighting') return
    // A second parry must be a conscious choice after the clash.
    if (action === 'parry' && this.player.pose === 'parry' && !this.counter) return
    this.queued = { action, life: action === 'slash' ? 0.29 : 0.17 }
  }
  act(action: Action) {
    const p = this.player
    if (this.counter > 0 && (action === 'slash' || action === 'parry')) {
      this.queued = undefined
      if (action === 'parry' && !this.canMend) return
      this.counter = 0
      this.comboExpiry = 0
      if (action === 'slash') {
        this.knockback.setScalar(0)
        p.play('balas', 0.53, 0.41)
        this.signal('draw', p.pos)
      } else {
        this.spirit -= mendCost
        p.hp = Math.min(100, p.hp + 12)
        p.play('mend', 0.49)
        this.signal('mend', p.pos)
      }
      return
    }
    const cancel = p.pose === 'slash' && action !== 'slash' && p.t > 0.36
    if (p.pose !== 'idle' && !cancel && !this.counter) return
    // Accept a guard just before the gold flash on the first active frame.
    if (
      action === 'parry' &&
      this.incoming &&
      this.enemy.untilHit > guardTime &&
      this.enemy.untilHit <= guardTime + 0.05
    )
      return
    this.queued = undefined
    const cost = { slash: 13, parry: 8, roll: 22, ultimate: 0 }[action]
    if (action === 'ultimate' && this.enemy.pose === 'rage') return
    if (action === 'ultimate' && this.spirit < 100) return this.signal('empty', p.pos)
    if (this.stamina < cost) return this.signal('tired', p.pos)
    this.counter = 0
    this.stamina -= cost
    this.exhausted = 0.38
    if (action === 'slash') {
      p.combo = this.timer < this.comboExpiry ? (p.combo + 1) % 3 : 0
      p.play(action, [0.39, 0.412, 0.57][p.combo], p.combo === 2 ? 0.47 : 0.407)
      this.comboExpiry = this.timer + p.duration + 0.39
      this.signal('slash', p.pos)
    } else if (action === 'parry') {
      p.play(action, 0.51)
    } else if (action === 'roll') {
      this.roll.copy(this.move.lengthSq() > 0.05 ? this.move : this.axis.clone().negate()).normalize()
      p.play(action, 0.544)
      this.immunity = 0.394
      this.signal('dodge', p.pos)
    } else {
      this.spirit = 0
      this.stamina = 100
      this.immunity = 1.23
      p.play(action, 1.09, 0.5)
      this.signal('ultimate', p.pos)
    }
  }
  hurt(damage: number, blockable: boolean, source: Vector3) {
    const { player: p, enemy: b } = this
    if (this.immunity > 0 || this.state !== 'fighting') return
    // Test at the instant of contact, not at the end of its simulation substep.
    if (blockable && p.pose === 'parry' && p.elapsed + b.untilHit <= guardTime) {
      this.freeze = 0.079
      this.slow = 0.47
      this.parries++
      this.counter = counterTime
      this.knockback.copy(this.axis).multiplyScalar(-5.5)
      this.signal('parry', p.pos.clone().addScaledVector(this.axis, Math.min(0.98, this.distance * 0.51)))
      this.spirit = Math.min(100, this.spirit + 33)
      this.stamina = Math.min(100, this.stamina + 28)
      this.immunity = counterTime
      this.strike(1.6, 47, true)
      return
    }
    this.counter = 0
    this.signal('damaged', p.pos)
    p.hp = Math.max(0, p.hp - damage)
    this.knockback.subVectors(p.pos, source).normalize().multiplyScalar(5)
    this.freeze = 0.058
    this.immunity = 0.71
    this.comboExpiry = 0
    if (!p.hp) this.finish('defeat', p)
    else p.play('hurt', 0.35)
  }
  strike(damage: number, pressure: number, parried = false) {
    const b = this.enemy
    if (this.state !== 'fighting' || b.pose === 'rage') return
    b.hp = Math.max(0, b.hp - damage * (b.pose === 'stagger' ? staggerMultiplier : 1))
    if (!parried) {
      const counter = this.player.pose === 'balas'
      if (counter) this.counters++
      this.freeze = counter ? 0.106 : damage >= 4 ? 0.084 : 0.047
      this.signal(counter ? 'balas' : 'hit', b.pos.clone().lerp(this.player.pos, 0.29))
    }
    if (!b.hp) return this.finish('victory', b)
    if (b.hp <= 50 && b.phase === 1) {
      b.hp = 50
      this.counter = 0
      b.phase = 2
      b.play('rage', 2.12, 0.65)
      this.hazards = []
      this.posture = 0
      this.signal('rage', b.pos)
      this.recovery = 0.32
    } else if (b.pose !== 'stagger') {
      this.posture = Math.min(100, this.posture + pressure)
      if (this.posture >= 100) {
        this.hazards = this.hazards.filter((h) => h.kind !== 'triangle')
        this.signal('stagger', b.pos)
        b.play('stagger', 2.21)
        this.recovery = 0.38
      } else if (parried) {
        b.play('hurt', 0.92)
        this.recovery = 0.45
      }
    }
  }
  finish(state: 'victory' | 'defeat', actor: Actor) {
    this.state = state
    this.counter = 0
    this.queued = undefined
    actor.play('dead', 1.19)
    this.hazards = []
    this.signal(state, actor.pos)
    this.slow = 0.61
  }
  private chooseAttack(): Attack {
    // Teach both reads before responding to the player's positioning.
    const ignited = this.enemy.phase === 2
    if (!this.attackIndex) return ignited ? 'runes' : 'slam'
    if (this.attackIndex === 1) return 'sweep'
    if (ignited && this.previousAttack !== 'runes' && (this.distance > 3.4 || this.attackIndex % 4 === 0))
      return 'runes'
    if (this.repeat) return this.previousAttack === 'sweep' ? 'slam' : 'sweep'
    const circling = Math.abs(this.player.side) > 0.42
    return circling || this.move.dot(this.axis) < -0.4 ? 'sweep' : 'slam'
  }
  startAttack() {
    const b = this.enemy
    const mode = this.chooseAttack()
    this.repeat = this.attackIndex > 0 && this.previousAttack === mode
    this.previousAttack = mode
    this.attackIndex++
    this.pursuing = 0
    const length = mode === 'runes' ? 1.94 : (mode === 'slam' ? 1.72 : 1.47) * (b.phase === 2 ? 0.89 : 1)
    b.play(mode, length, mode === 'runes' ? 0.684 : 0.56)
    this.signal('warn', b.pos)
    if (mode === 'runes') {
      for (let i = -1; i <= 1; i++) {
        const origin = this.player.pos
          .clone()
          .add(vec(-this.axis.z, this.axis.x).multiplyScalar(i * 3.46))
        this.hazards.push({
          kind: 'triangle',
          origin,
          duration: length * b.hit,
          life: 0,
          hit: false,
        })
      }
    }
  }
  wave() {
    this.hazards.push({
      kind: 'wave',
      origin: this.enemy.pos.clone(),
      duration: 1.94,
      life: 0,
      hit: false,
    })
  }
  stepHazards(dt: number) {
    const p = this.player
    this.hazards = this.hazards.filter((h) => {
      h.life += dt
      if (h.kind === 'wave') {
        if (!h.hit && Math.abs(h.origin.distanceTo(p.pos) - h.life * 8.3) < 0.45) {
          this.hurt(12, false, h.origin)
          h.hit = true
        }
      } else if (!h.hit && h.life >= h.duration) {
        this.signal('eruption', h.origin)
        if (insideRune(p.pos.x - h.origin.x, p.pos.z - h.origin.z)) this.hurt(22, false, h.origin)
        h.hit = true
      }
      return h.life < h.duration
    })
  }
  // Fixed substeps keep the impact windows and expanding wave collisions independent of frame rate.
  update(delta: number) {
    if (this.state === 'waiting') return 0
    let elapsed = 0
    while (delta > 1e-6) {
      const step = Math.min(delta, 1 / 120)
      delta -= step
      if (this.freeze > 0) {
        this.freeze -= step
        continue
      }
      const dt = this.slow > 0 ? step * 0.31 : step
      this.slow -= step
      this.timer += dt
      elapsed += dt
      this.step(dt)
    }
    return elapsed
  }
  step(dt: number) {
    const { player: p, enemy: b, axis } = this
    const recovering = b.pose === 'stagger'
    const before = b.untilHit
    p.tick(dt)
    b.tick(dt)
    if (recovering && b.pose === 'idle') this.posture = 0
    if (this.state !== 'fighting') {
      this.endTime += dt
      return
    }
    this.immunity -= dt
    this.counter = Math.max(0, this.counter - dt)
    if (this.incoming && before > guardTime && b.untilHit <= guardTime) this.signal('beat', b.pos)
    this.exhausted -= dt
    this.recovery -= dt
    if (this.queued) {
      this.queued.life -= dt
      if (this.queued.life < 0) this.queued = undefined
      else this.act(this.queued.action)
    }
    if (this.exhausted < 0 && p.pose !== 'slash') this.stamina = Math.min(100, this.stamina + 29 * dt)
    const moving = this.move.length()
    const rate = p.pose === 'idle' ? 1 : p.pose === 'parry' ? 0.24 : 0
    p.speed = MathUtils.damp(p.speed, moving * rate, 14, dt)
    p.stride += dt * 10 * p.speed
    p.side = MathUtils.damp(p.side, axis.x * this.move.z - axis.z * this.move.x, 11, dt)
    p.pos.addScaledVector(this.move, 4.36 * dt * rate)
    if (p.pose === 'roll') p.pos.addScaledVector(this.roll, dt * 9 * Math.sin(p.t * Math.PI))
    p.pos.addScaledVector(this.knockback, dt)
    this.knockback.multiplyScalar(Math.exp(-dt * 7))
    if (p.pose === 'balas') {
      if (this.distance > 1.68 && p.t < p.hit) p.pos.addScaledVector(axis, dt * 12)
      if (p.impact && this.distance < 3.05) {
        this.strike(7, 32)
        if (this.state !== 'fighting') return
      }
    } else if (p.pose === 'slash' || p.pose === 'ultimate') {
      const ultimate = p.pose === 'ultimate'
      if (this.distance > 1.68 && p.t < p.hit) p.pos.addScaledVector(axis, dt * (ultimate ? 11.6 : 3.47))
      if (p.impact && this.distance < (ultimate ? 5.83 : 2.68) && b.pose !== 'rage') {
        if (!ultimate) this.spirit = Math.min(100, this.spirit + 9)
        this.strike(ultimate ? 14 : [2.25, 2.75, 4.2][p.combo], ultimate ? 64 : [10, 12, 18][p.combo])
        if (this.state !== 'fighting') return
      }
    }
    if (b.pose === 'stagger') this.posture = 100 * (1 - b.t)
    else this.posture = Math.max(0, this.posture - 2.17 * dt)
    this.face()
    const gap = this.distance
    const closing = b.pose === 'idle' && gap > 2.37
    b.speed = MathUtils.damp(b.speed, closing ? 1 : 0, 8, dt)
    b.stride += dt * 4.65 * b.speed
    if (b.pose === 'idle') {
      this.pursuing += dt
      if (closing) b.pos.addScaledVector(axis, -dt * (b.phase === 2 ? 2.49 : 1.74))
      if (this.recovery <= 0 && (gap < 2.78 || (this.pursuing > 3.72 && b.phase === 2))) {
        this.startAttack()
      }
    } else if (b.pose === 'rage' && b.impact) {
      this.attackIndex = 0
      this.signal('slam', b.pos)
      this.wave()
    } else if (b.pose === 'slam' || b.pose === 'sweep' || b.pose === 'runes') {
      // Stop tracking AND travelling when the sector turns gold.
      if (b.untilHit > guardTime && b.untilHit < guardTime + 0.24 && gap > 1.94 && b.pose !== 'runes') {
        b.pos.addScaledVector(vec(Math.sin(b.angle), Math.cos(b.angle)), dt * 2.97)
      }
      if (b.impact) {
        this.recovery = b.phase === 1 ? 1.17 : 0.95
        if (b.pose !== 'runes') {
          const front = vec(Math.sin(b.angle), Math.cos(b.angle))
          this.signal(b.pose, b.pos.clone().addScaledVector(front, 2.26))
          if (this.inSector(b.pose)) this.hurt(blows[b.pose].damage, true, b.pos)
          if (b.phase === 2 && b.pose === 'sweep') this.wave()
        }
      }
    }
    if (this.state === 'fighting') this.stepHazards(dt)
    if (p.hp <= 0) this.hazards = []
    if (this.distance < 1.68) p.pos.addScaledVector(axis, this.distance - 1.68)
    p.pos.clampLength(0, 9.05)
    b.pos.clampLength(0, 7.31)
    this.face()
  }
}
