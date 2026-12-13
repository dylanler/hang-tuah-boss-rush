import test from 'node:test'
import assert from 'node:assert/strict'
import { Duel, insideRune } from '../src/duel.ts'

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
test('the posture break interrupts a windup and increases incoming damage', () => {
  const { duel: d } = fight()
  d.update(0.2)
  d.strike(1, 100)
  assert.equal(d.enemy.pose, 'stagger')
  d.strike(5, 0)
  assert.ok(d.enemy.hp < 94)
  d.update(2.4)
  assert.equal(d.player.hp, 100)
})
test('phase transition emits a shockwave and triangulated eruptions', () => {
  const { duel: d, events } = fight()
  d.strike(56, 2)
  assert.equal(d.enemy.hp, 50)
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
