import type { Signal } from './duel'

export class Score {
  ctx?: AudioContext
  bus?: GainNode
  buffer?: AudioBuffer
  muted = false
  playing = false
  phase = 1
  private beat = 0
  private next = 0
  awaken() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      this.bus = ctx.createGain()
      this.bus.gain.value = this.muted ? 0 : 0.42
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -12
      limiter.release.value = 0.19
      this.bus.connect(limiter)
      limiter.connect(ctx.destination)
      this.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const a = this.buffer.getChannelData(0)
      for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1
      window.setInterval(() => this.sequence(), 70)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }
  toggle() {
    this.muted = !this.muted
    this.awaken()
    this.bus!.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx!.currentTime, 0.027)
  }
  tone(
    start: number,
    hz: number,
    to: number,
    life: number,
    vol: number,
    shape: OscillatorType = 'sine',
  ) {
    const ctx = this.ctx!,
      s = ctx.createOscillator(),
      g = ctx.createGain()
    s.type = shape
    s.frequency.setValueAtTime(hz, start)
    s.frequency.exponentialRampToValueAtTime(to, start + life * 0.62)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.exponentialRampToValueAtTime(vol, start + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, start + life)
    s.connect(g)
    g.connect(this.bus!)
    s.start(start)
    s.stop(start + life)
  }
  noise(start: number, hz: number, to: number, life: number, vol: number) {
    const ctx = this.ctx!,
      s = ctx.createBufferSource(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter()
    s.buffer = this.buffer!
    s.loop = true
    f.type = 'bandpass'
    f.Q.value = 0.86
    f.frequency.setValueAtTime(hz, start)
    f.frequency.exponentialRampToValueAtTime(to, start + life)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.linearRampToValueAtTime(vol, start + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, start + life)
    s.connect(f)
    f.connect(g)
    g.connect(this.bus!)
    s.start(start)
    s.stop(start + life)
  }
  gong(t: number, hz: number, life: number, gain: number) {
    for (const [ratio, g] of [
      [1, 1],
      [1.009, 0.46],
      [2.48, 0.32],
      [3.86, 0.11],
      [5.31, 0.086],
      [6.82, 0.058],
    ]) {
      this.tone(t, hz * ratio, hz * ratio * 0.983, life / ratio ** 0.43, gain * g)
    }
  }
  drum(t: number, gain: number) {
    this.tone(t, 139, 46, 0.57, gain)
    this.tone(t, 227, 89, 0.24, 0.34 * gain, 'triangle')
    this.noise(t, 2990, 120, 0.19, 0.48 * gain)
  }
  sequence() {
    const ctx = this.ctx
    if (!ctx || !this.playing || ctx.state !== 'running') return
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.027
    while (this.next < ctx.currentTime + 0.18) {
      const fast = this.phase === 2,
        i = this.beat % 16,
        t = this.next
      if (i % 4 === 0 || i === 7 || i === 10 || (fast && i % 2 === 0))
        this.drum(t, i % 4 === 0 ? 0.46 : 0.25)
      if (i % 4 === 3) this.noise(t, 3800, 900, 0.118, 0.052)
      if (i === 0) this.gong(t, this.beat % 64 === 48 ? 69.3 : 55, 4.85, 0.24)
      const melody = [
        220, 0, 330, 0, 349, 277, 0, 220, 0, 165, 0, 208, 220, 330, 0, 0, 220, 0, 165, 0, 208, 0, 220, 0,
        277, 0, 349, 330, 277, 0, 0, 165,
      ]
      const note = melody[this.beat % melody.length]
      if (note) this.gong(t, note, 1.35, 0.102)
      if (fast && i % 2 !== 0) this.gong(t, melody[(i + 1) % 16] * 2 || 440, 0.63, 0.041)
      this.next += fast ? 0.165 : 0.208
      this.beat++
    }
  }
  cue(action: Signal) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime
    switch (action) {
      case 'slash':
      case 'dodge':
        this.noise(t, action === 'slash' ? 5800 : 1230, 124, 0.37, 0.59)
        break
      case 'sweep':
      case 'slam':
      case 'eruption':
        this.drum(t, 1.4)
        this.noise(t, 740, 84, 1, 0.78)
        this.tone(t, 92, 23, 1.07, 0.86)
        break
      case 'hit':
      case 'parry':
        this.noise(t, 6300, 2300, 0.21, 0.74)
        this.gong(t, action === 'hit' ? 699 : 991, action === 'parry' ? 2.71 : 0.79, 0.43)
        this.drum(t, 0.67)
        break
      case 'damaged':
        this.noise(t, 550, 74, 0.41, 0.92)
        this.drum(t, 1.17)
        break
      case 'warn':
        this.tone(t, 79, 169, 0.68, 0.19, 'triangle')
        this.noise(t, 100, 703, 0.62, 0.27)
        break
      case 'stagger':
        this.gong(t, 183, 1.71, 0.51)
        break
      case 'ultimate':
      case 'victory':
        for (let j = 0; j < 5; j++) this.gong(t + j * 0.098, [220, 277, 330, 440, 660][j], 2.7, 0.24)
        this.noise(t, 462, 7800, 0.96, 0.43)
        break
      case 'defeat':
      case 'rage':
        this.gong(t, 61, 3.8, 0.42)
        this.tone(t, 112, 32, 2.7, 0.49, 'triangle')
        this.noise(t, 1020, 60, 2.61, 0.76)
    }
  }
}
