import test from 'node:test'
import assert from 'node:assert/strict'
import { Duel, blows, counterTime, guardTime, insideRune } from '../src/duel.ts'

function fight() {
  const events = []
  const duel = new Duel((event) => events.push(event))
  duel.enemy.pos.copy(duel.player.pos).addScaledVector(duel.axis, 2.05)
  duel.start()
  return { duel, events }
}
test('the boss waits for input and the three slash variants flow together', () => {
  const d = new Duel(() => {})
  d.update(20)
  assert.equal(d.timer, 0)
  d.enemy.pos.copy(d.player.pos).addScaledVector(d.axis, 2)
  d.recovery = 10
  for (let i = 0; i < 3; i++) {
    d.input('slash')
    d.update(0.03)
    assert.equal(d.player.combo, i)
    d.update(0.69)
  }
  assert.ok(d.spirit > 42 && d.enemy.hp < 95 && d.posture > 15)
})
test('only a well-timed parry stops the slam and opens a slow motion counter', () => {
  for (const timing of [0.14, 0.45]) {
    const { duel: d, events } = fight()
    d.update(0.05)
    d.update(d.enemy.duration * d.enemy.hit - d.enemy.elapsed - timing)
    d.input('parry')
    d.update(timing + 0.04)
    if (timing < 0.2) {
      assert.equal(d.player.hp, 100)
      assert.ok(events.includes('parry') && d.slow > 0 && d.posture > 35)
    } else assert.ok(d.player.hp < 100)
  }
})
test('rolling through a sweep uses stamina and protects for a limited duration', () => {
  const { duel: d } = fight()
  d.attackIndex = 1
  d.update(0.05)
  d.update(d.enemy.duration * d.enemy.hit - d.enemy.elapsed - 0.12)
  d.input('roll')
  d.update(0.26)
  assert.equal(d.player.hp, 100)
  assert.ok(d.stamina < 100 && d.immunity > 0)
  d.update(0.32)
  assert.ok(d.immunity < 0)
})

function windUp(beforeImpact, index = 0) {
  const { duel, events } = fight()
  duel.attackIndex = index
  duel.update(0.02)
  duel.update(duel.enemy.untilHit - beforeImpact)
  return { duel, events }
}

test('each marked sector locks its direction and reach on the single gold beat', () => {
  for (const index of [0, 1]) {
    const { duel: d, events } = windUp(guardTime - 0.01, index)
    const mode = d.incoming
    const { angle, pos } = d.enemy
    const origin = pos.clone()
    const { reach, cosine } = blows[mode]
    for (const [r, offset, danger] of [
      [reach - 0.01, 0, true],
      [reach + 0.01, 0, false],
      [2, Math.acos(cosine) - 0.01, true],
      [2, Math.acos(cosine) + 0.01, false],
    ]) {
      d.player.pos.set(pos.x + r * Math.sin(angle + offset), 0, pos.z + r * Math.cos(angle + offset))
      d.face()
      assert.equal(d.inSector(mode), danger)
    }
    d.update(0.27)
    assert.equal(d.enemy.angle, angle)
    assert.ok(origin.equals(d.enemy.pos))
    assert.equal(d.player.hp, 100)
    assert.equal(events.filter((e) => e === 'beat').length, 1)
    assert.equal(d.incoming, undefined)
  }
})

test('a slightly early guard and pre-impact slash buffer one free Balas through hit stop', () => {
  for (const rate of [15, 30, 60, 120]) {
    const { duel: d, events } = windUp(guardTime + 0.04)
    d.input('parry')
    while (d.enemy.untilHit > 0.1) d.update(1 / rate)
    d.input('slash')
    while (!d.parries && d.player.hp === 100 && d.timer < 2) d.update(1 / rate)
    assert.equal(d.parries, 1)
    const remaining = d.counter
    d.update(0)
    assert.equal(d.counter, remaining)
    for (let i = 0; i < rate; i++) d.update(1 / rate)
    assert.equal(d.counters, 1)
    assert.equal(d.counter, 0)
    assert.equal(d.stamina, 100)
    assert.ok(d.posture > 70 && d.enemy.hp < 92)
    assert.equal(events.filter((e) => e === 'balas').length, 1)
  }
})

test('mending requires a fresh parry after contact, spends spirit once and caps health', () => {
  const { duel: d, events } = windUp(0.17, 1)
  d.player.hp = 94
  d.input('parry')
  d.update(0.09)
  d.input('parry')
  d.update(0.25)
  assert.equal(d.player.hp, 94)
  assert.equal(d.canMend, true)
  const spirit = d.spirit
  d.input('parry')
  d.update(0.09)
  assert.equal(d.player.hp, 100)
  assert.equal(d.spirit, spirit - 25)
  assert.equal(d.canMend, false)
  assert.equal(d.counter, 0)
  assert.ok(events.includes('mend') && !events.includes('balas'))
})

test('full health preserves the choice and an expired opening reverts to a regular slash', () => {
  const { duel: d } = windUp(0.12)
  d.input('parry')
  d.update(0.3)
  d.input('parry')
  d.update(0.1)
  assert.ok(d.counter > 0 && !d.canMend)
  assert.equal(d.spirit, 75)
  d.update(counterTime + 0.4)
  d.input('slash')
  d.update(0.01)
  assert.equal(d.player.pose, 'slash')
})

test('breaking the rune cast removes its triangles and prevents invisible delayed damage', () => {
  const { duel: d, events } = fight()
  d.enemy.phase = 2
  d.update(0.2)
  assert.equal(d.hazards.length, 3)
  d.strike(1, 100)
  assert.equal(d.hazards.length, 0)
  d.update(1.7)
  assert.equal(d.player.hp, 100)
  assert.ok(!events.includes('eruption'))
})
test('the posture break interrupts a windup and increases incoming damage', () => {
  const { duel: d } = fight()
  d.update(0.2)
  d.strike(1, 100)
  assert.equal(d.enemy.pose, 'stagger')
  d.strike(5, 0)
  assert.ok(d.enemy.hp < 94)
  d.update(d.freeze)
  assert.equal(d.posture, 100)
  d.update(d.enemy.duration / 2)
  assert.ok(Math.abs(d.posture - 50) < 1)
  d.update(1.295)
  assert.equal(d.posture, 0)
  assert.equal(d.player.hp, 100)
})
test('the Warden reads footwork after the opening pair and changes after two of the same blow', () => {
  for (const circling of [true, false]) {
    const { duel: d } = fight()
    d.player.side = circling ? 1 : 0
    const attacks = Array.from({ length: 4 }, () => {
      d.startAttack()
      return d.incoming
    })
    const reply = circling ? ['sweep', 'slam'] : ['slam', 'slam']
    assert.deepEqual(attacks, ['slam', 'sweep', ...reply])
  }
})
test('phase two answers distance with runes and leaves a gap before casting again', () => {
  const { duel: d } = fight()
  d.enemy.phase = 2
  d.attackIndex = 2
  d.player.pos.addScaledVector(d.axis, -2)
  d.startAttack()
  assert.equal(d.enemy.pose, 'runes')
  d.startAttack()
  assert.equal(d.incoming, 'slam')
})
test('the phase change preserves Spirit damage and stagger bonuses', () => {
  for (const stagger of [false, true]) {
    const { duel: d } = fight()
    d.enemy.hp = 51
    if (stagger) d.enemy.play('stagger', 2)
    d.strike(14, 0)
    assert.equal(d.enemy.phase, 2)
    assert.equal(d.enemy.hp, 51 - 14 * (stagger ? 1.6 : 1))
  }
})

test('phase transition emits a shockwave and triangulated eruptions', () => {
  const { duel: d, events } = fight()
  d.strike(56, 2)
  assert.equal(d.enemy.hp, 44)
  assert.equal(d.enemy.phase, 2)
  d.update(1.6)
  assert.ok(d.hazards.some((h) => h.kind === 'wave'))
  d.update(1.16)
  assert.equal(d.hazards.filter((h) => h.kind === 'triangle').length, 3)
  assert.ok(insideRune(0, -2) && insideRune(2, 1.16))
  assert.ok(!insideRune(2, 0) && !insideRune(0, 1.5))
  d.update(1.4)
  assert.ok(events.includes('eruption') && d.player.hp < 100)
})
test('ultimate needs full spirit and can end the duel', () => {
  const { duel: d, events } = fight()
  d.input('ultimate')
  d.update(0.02)
  assert.ok(events.includes('empty'))
  d.spirit = 100
  d.enemy.hp = 1
  d.enemy.phase = 2
  d.input('ultimate')
  d.update(1.1)
  assert.equal(d.spirit, 0)
  assert.equal(d.state, 'victory')
})
test('the Warden can defeat an idle player', () => {
  const { duel: d } = fight()
  d.update(40)
  assert.equal(d.state, 'defeat')
  assert.equal(d.player.hp, 0)
})

test('the full fight is winnable at different frame rates using only movement and action inputs', () => {
  for (const rate of [15, 30, 60, 120]) {
    const events = []
    const d = new Duel((key) => events.push(key))
    d.start()
    for (let i = 0; i < rate * 60 && d.state === 'fighting'; i++) {
      const b = d.enemy,
        window = (b.hit - b.t) * b.duration
      d.move.copy(d.axis)
      if (window < 0.16 && window > 0 && ['slam', 'sweep'].includes(b.pose)) d.input('parry')
      else if (window < 0.12 && window > 0 && ['runes', 'rage'].includes(b.pose)) {
        d.move.negate()
        d.input('roll')
      } else if (d.spirit === 100 && b.pose !== 'rage') d.input('ultimate')
      else if (d.player.pose === 'idle' && d.distance < 3.3 && b.pose !== 'rage' && d.stamina > 23)
        d.input('slash')
      d.update(1 / rate)
    }
    assert.equal(d.state, 'victory')
    for (const event of ['rage', 'ultimate', 'parry', 'victory']) assert.ok(events.includes(event))
  }
})
