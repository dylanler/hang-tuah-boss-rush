import type { Signal } from './duel'

// Portable builds can embed the same files without making a file:// request.
function track(name: 'score' | 'intro' | 'payoff') {
  const file = name + '.mp3'
  return window.ledangMaps ? window.ledangMaps[file] : '/' + file
}

export class Score {
  ctx?: AudioContext
  bus?: GainNode
  buffer?: AudioBuffer
  muted = false
  private playing = false
  private paused = false
  private music?: HTMLAudioElement
  private musicGain?: GainNode
  private fallback = false
  private clock?: number
  private voice?: AudioBufferSourceNode
  private speech = Promise.resolve()
  private generation = 0
  private rewarded = false
  phase = 1
  private beat = 0
  private next = 0
  private awaken() {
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
      this.clock = window.setInterval(() => this.sequence(), 70)
    }
    void this.ctx.resume().catch(() => {})
    if (!this.playing || this.fallback) return
    if (!this.music) {
      const url = track('score')
      if (!url) {
        this.fallback = true
        return
      }
      const music = (this.music = new Audio())
      music.loop = true
      this.musicGain = this.ctx.createGain()
      this.musicGain.gain.value = 0.46
      this.ctx.createMediaElementSource(music).connect(this.musicGain)
      this.musicGain.connect(this.bus!)
      music.onerror = () => {
        if (this.music === music) this.fallback = true
      }
      music.src = url
    }
    // A pause can abort an in-flight play(). Only a media error warrants
    // replacing the score with the procedural sequence.
    void this.music.play().catch(() => {})
  }
  start() {
    this.playing = true
    if (this.muted) return
    this.awaken()
    this.say('intro')
  }
  private say(name: 'intro' | 'payoff') {
    const url = track(name)
    const ctx = this.ctx
    if (!url || !ctx) return
    const token = this.generation
    // Use the unlocked context for later speech, including on touch devices.
    // Queue the reward behind short openings instead of talking over them.
    this.speech = this.speech
      .then(async () => {
        if (token !== this.generation) return
        const response = await fetch(url)
        if (!response.ok) return
        const clip = await ctx.decodeAudioData(await response.arrayBuffer())
        if (token !== this.generation) return
        const voice = (this.voice = ctx.createBufferSource())
        const gain = ctx.createGain()
        gain.gain.value = 1.85
        voice.buffer = clip
        voice.connect(gain)
        gain.connect(this.bus!)
        this.musicGain?.gain.setTargetAtTime(0.22, ctx.currentTime, 0.04)
        await new Promise<void>((resolve) => {
          voice.onended = () => resolve()
          voice.start()
        })
        if (token !== this.generation) return
        this.voice = undefined
        this.musicGain?.gain.setTargetAtTime(0.46, ctx.currentTime, 0.21)
      })
      .catch(() => {
        // Voice files are optional in offline and development builds.
      })
  }
  private silenceVoice() {
    this.generation++
    this.voice?.stop()
    this.voice = undefined
    this.speech = Promise.resolve()
    this.musicGain?.gain.setTargetAtTime(0.46, this.ctx!.currentTime, 0.1)
  }
  pause() {
    this.paused = true
    this.music?.pause()
    void this.ctx?.suspend()
  }
  resume() {
    this.paused = false
    if (!this.muted && (this.playing || this.ctx)) this.awaken()
  }
  // Some mobile browsers grant activation on touch release, after pointerdown.
  unlock() {
    if (!this.playing || this.paused || this.muted) return
    if (this.ctx?.state !== 'running' || (!this.fallback && this.music?.paused)) this.awaken()
  }
  private finish() {
    this.playing = false
    this.music?.pause()
    this.silenceVoice()
  }
  reset() {
    this.finish()
    window.clearInterval(this.clock)
    // Discard scheduled drums, long gong tails and partially played clips.
    void this.ctx?.close()
    this.ctx = undefined
    this.bus = undefined
    this.buffer = undefined
    this.music = undefined
    this.musicGain = undefined
    this.paused = this.fallback = this.rewarded = false
    this.beat = this.next = 0
    this.phase = 1
  }
  toggle() {
    this.muted = !this.muted
    if (this.muted) {
      this.silenceVoice()
      this.music?.pause()
    } else if (!this.paused && this.playing) this.awaken()
    this.bus?.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx!.currentTime, 0.027)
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
    if (!ctx || !this.playing || this.paused || this.muted || !this.fallback || ctx.state !== 'running')
      return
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
    if (action === 'victory' || action === 'defeat') this.finish()
    if (!this.ctx || this.muted || this.paused) return
    if (!this.rewarded && (action === 'parry' || action === 'stagger')) {
      this.rewarded = true
      this.say('payoff')
    }
    const t = this.ctx.currentTime
    switch (action) {
      case 'beat':
        this.tone(t, 1320, 1180, 0.14, 0.24)
        this.tone(t + 0.024, 1760, 1650, 0.11, 0.15)
        break
      case 'draw':
        this.noise(t, 230, 4900, 0.29, 0.49)
        this.tone(t, 212, 895, 0.28, 0.18, 'triangle')
        break
      case 'balas':
        this.drum(t, 1.16)
        this.noise(t, 7000, 310, 0.46, 0.86)
        this.gong(t, 440, 1.27, 0.37)
        this.gong(t + 0.053, 660, 1.46, 0.25)
        break
      case 'mend':
        this.gong(t, 330, 1.6, 0.23)
        this.gong(t + 0.14, 494, 1.4, 0.16)
        this.noise(t, 910, 2200, 0.81, 0.16)
        break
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
