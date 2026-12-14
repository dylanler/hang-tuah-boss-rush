import test from 'node:test'
import assert from 'node:assert/strict'
import { Score } from '../src/sound.ts'

// Use the browser interfaces without real files, timers, or an audio device.
function setup(t) {
  const tracks = []
  const voices = []
  const node = () => ({ connect() {} })
  const browser = {
    window: { setInterval() {}, clearInterval() {} },
    Audio: class {
      constructor() {
        tracks.push(this)
      }
      async play() {
        this.paused = false
      }
      pause() {
        this.paused = true
      }
    },
    AudioContext: class {
      sampleRate = 8
      currentTime = 0
      async resume() {
        this.state = 'running'
      }
      async suspend() {
        this.state = 'suspended'
      }
      async close() {
        this.state = 'closed'
      }
      createGain() {
        return { ...node(), gain: { setTargetAtTime() {} } }
      }
      createDynamicsCompressor() {
        return { ...node(), threshold: {}, release: {} }
      }
      createBuffer() {
        return { getChannelData: () => new Float32Array(8) }
      }
      createMediaElementSource() {
        return node()
      }
      async decodeAudioData(name) {
        return name
      }
      createBufferSource() {
        return {
          ...node(),
          start() {
            voices.push(this)
          },
          stop() {
            this.onended()
          },
        }
      }
    },
    fetch: async (url) => ({ ok: true, arrayBuffer: async () => url }),
  }
  for (const [key, value] of Object.entries(browser)) {
    const original = globalThis[key]
    globalThis[key] = value
    t.after(() => {
      if (original === undefined) delete globalThis[key]
      else globalThis[key] = original
    })
  }
  const score = new Score()
  const drum = t.mock.method(score, 'drum', () => {})
  for (const sound of ['noise', 'tone', 'gong']) t.mock.method(score, sound, () => {})
  return { score, tracks, voices, drum }
}

const flush = () => new Promise((resolve) => setImmediate(resolve))

test('the score streams alone and a single reward waits for the intro across pause', async (t) => {
  const { score, tracks, voices, drum } = setup(t)
  score.start()
  score.sequence()
  assert.equal(tracks[0].src, '/score.mp3')
  assert.equal(tracks[0].loop, true)
  assert.equal(drum.mock.callCount(), 0)
  score.cue('parry')
  score.cue('stagger')
  await flush()
  assert.deepEqual(
    voices.map((v) => v.buffer),
    ['/intro.mp3'],
  )
  score.pause()
  score.unlock()
  assert.equal(tracks[0].paused, true)
  assert.equal(score.ctx.state, 'suspended')
  score.resume()
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].paused, false)
  voices[0].onended()
  await flush()
  assert.deepEqual(
    voices.map((v) => v.buffer),
    ['/intro.mp3', '/payoff.mp3'],
  )
  score.cue('victory')
  assert.equal(tracks[0].paused, true)
})

test('mute and restart cancel pending voices, reset cues and gate fallback percussion', async (t) => {
  const { score, tracks, voices, drum } = setup(t)
  score.start()
  score.toggle()
  await flush()
  assert.equal(voices.length, 0)
  assert.equal(tracks[0].paused, true)
  score.reset()
  score.start()
  assert.equal(tracks.length, 1)
  score.toggle()
  tracks[0].onerror()
  score.sequence()
  assert.equal(drum.mock.callCount(), 0)
  tracks[1].onerror()
  score.sequence()
  assert.equal(drum.mock.callCount(), 1)
  score.cue('stagger')
  score.reset()
  score.start()
  await flush()
  assert.deepEqual(
    voices.map((v) => v.buffer),
    ['/intro.mp3'],
  )
  voices[0].onended()
  score.cue('stagger')
  await flush()
  assert.equal(voices[1].buffer, '/payoff.mp3')
})
