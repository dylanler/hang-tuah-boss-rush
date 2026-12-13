import * as T from 'three'
import { clamp, PI, random, tau, shape, surface, v } from './art'
import type { Duel, Hazard, Signal } from './duel'

const vertexShader = `
 varying vec2 xy;
 void main(){
   xy=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const blend = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }
const fireShader = `
 varying vec2 xy;
 uniform float time, progress;
 uniform bool wave;
 void main(){
   vec2 p=(xy-.5)*vec2(6.,-6.);
   float dist=max(p.y-1.35,abs(p.x)*.8660254-p.y*.5-1.35);
   float pulse=.66+.23*sin(time*17.);
   float a=atan(p.y,p.x);
   float flame=sin(a*33.+time*5.)*.4+sin(a*91.-time*8.)*.3+sin(p.x*21.+p.y*9.-time*3.)*.24;
   float line=abs(dist+.046);
   float fl=0.;
   if(wave){
     float d=abs(length(p)-2.8+flame*.034);
     fl=(.27+.17*flame)*exp(-d*8.)+exp(-d*31.);
   }else{
     float r=length(p);
     float glyph=abs(r-.98);
     float spines=abs(sin(a*12.+time*.4))*.1+abs(r-.94)*.5;
     float inside=max(-p.y-.54,abs(p.x)*.866+p.y*.5-.54);
     line=min(line,min(abs(dist+.235),min(glyph,min(spines,abs(inside)))));
     fl=.63*exp(-line*51.)+exp(-line*9.)*.19+step(dist,.0)*(.093+progress*.12+flame*.03);
     fl+=step(dist,0.)*exp(-abs(dist+1.35*(1.-progress))*15.)*.44;
     fl*=pulse+progress*.54;
   }
   gl_FragColor=vec4(mix(vec3(2.7,.05,.002),vec3(5.,2.,.08),smoothstep(.4,1.4,fl)),fl);
 }`

// A curved strip follows each action's arc. The two edges fade at different rates.
function ribbon(scene: T.Scene, golden: boolean) {
  const mat = new T.ShaderMaterial({
    ...blend,
    vertexShader,
    uniforms: { intensity: { value: 1 }, golden: { value: golden } },
    fragmentShader: `
    varying vec2 xy;uniform float intensity;uniform bool golden;
    void main(){
      float fade=pow(xy.x,.72)*smoothstep(1.,.89,xy.x)*intensity;
      float d=abs(xy.y-.81);
      float strands=pow(.5+.5*cos(81.*xy.y-4.*xy.x),5.);
      float glow=.83*exp(-d*6.)+.25*exp(-d*1.81)+.14*strands;
      vec3 c=golden?vec3(3.1,1.47,.083):vec3(3.8,.217,.009);
      c+=vec3(2.1,2.7,1.24)*exp(-d*57.);
      gl_FragColor=vec4(c,fade*glow*smoothstep(0.,.29,xy.y));
    }`,
  })
  const mesh = shape(
    scene,
    mat,
    surface(54, 3, () => [0, 0, 0]),
  )
  mesh.frustumCulled = false
  return { mat, mesh }
}
class BurstPool {
  geometry = new T.BufferGeometry()
  data = new Float32Array(6 * 670 * 6)
  points: T.Mesh
  next = 0
  constructor(scene: T.Scene) {
    const buf = new T.InterleavedBuffer(this.data, 6)
    buf.setUsage(T.DynamicDrawUsage)
    this.geometry.setAttribute('position', new T.InterleavedBufferAttribute(buf, 3, 0))
    this.geometry.setAttribute('color', new T.InterleavedBufferAttribute(buf, 3, 3))
    this.points = shape(scene, new T.MeshBasicMaterial({ ...blend, vertexColors: true }), this.geometry)
    this.points.frustumCulled = false
  }
  pool = Array.from({ length: 670 }, () => ({
    pos: v(0, 0, 0),
    vel: v(0, 0, 0),
    age: 0,
    life: 0,
    gold: false,
  }))
  create(p: T.Vector3, gold: boolean, n: number, power: number) {
    for (let j = 0; j < n; j++) {
      const q = this.pool[this.next++ % this.pool.length]
      q.pos.copy(p)
      const a = random() * tau,
        r = random() * power
      q.vel.set(r * Math.cos(a), power * (random() * 1.4 - 0.27), r * Math.sin(a))
      q.age = 0
      q.life = 0.22 + random() * 0.58
      q.gold = gold
    }
  }
  step(dt: number) {
    let count = 0
    for (const q of this.pool) {
      if (q.age >= q.life) continue
      q.age += dt
      q.vel.y -= dt * 12
      q.pos.addScaledVector(q.vel, dt)
      if (q.pos.y < 0) {
        q.vel.y *= -0.45
        q.pos.y = 0.05
      }
      const f = clamp(1 - q.age / q.life)
      for (const ix of [0, 1, 2, 2, 1, 3]) {
        const end = ix < 2 ? 0 : -0.044 * f,
          side = (ix % 2 === 0 ? -1 : 1) * 0.016 * f
        this.data[count++] = q.pos.x + q.vel.x * end + side
        this.data[count++] = q.pos.y + q.vel.y * end - side * 0.61
        this.data[count++] = q.pos.z + q.vel.z * end + side * 0.87
        this.data[count++] = f * 4.91
        this.data[count++] = f * (q.gold ? 2.79 : 0.64)
        this.data[count++] = f * (q.gold ? 0.68 : 0.012)
      }
    }
    this.geometry.setDrawRange(0, count / 6)
    this.geometry.attributes.position.needsUpdate = true
  }
}
export class Effects {
  sparks: BurstPool
  zones = new Map<Hazard, T.Mesh<T.PlaneGeometry, T.ShaderMaterial>>()
  shake = 0
  pain = 0
  flare = new T.PointLight(0xffb642, 0, 7)
  trails: ReturnType<typeof ribbon>[]
  constructor(readonly scene: T.Scene) {
    this.sparks = new BurstPool(scene)
    scene.add(this.flare)
    this.trails = [ribbon(scene, true), ribbon(scene, false)]
  }
  trigger(kind: Signal, p: T.Vector3) {
    const point = p.clone()
    let gold = false,
      n = 0,
      power = 4,
      bump = 0
    switch (kind) {
      case 'parry':
        gold = true
        n = 169
        power = 8
        point.y = 1.4
        bump = 0.15
        break
      case 'hit':
        gold = true
        n = 56
        point.y = 1.34
        bump = 0.075
        break
      case 'damaged':
        n = 56
        point.y = 1
        this.pain = 1
        bump = 0.183
        break
      case 'slam':
      case 'eruption':
        n = 153
        power = 7
        bump = 0.159
        break
      case 'sweep':
        n = 79
        power = 4
        bump = 0.09
        break
      case 'stagger':
      case 'rage':
        n = 158
        power = 8
        point.y = 1.81
        bump = 0.14
        break
      case 'ultimate':
        n = 132
        gold = true
        power = 7
        point.y = 0.7
        bump = 0.085
        break
      case 'victory':
        n = 414
        power = 8
        bump = 0.24
        point.y = 1.83
        break
    }
    this.shake = Math.max(bump, this.shake)
    if (!n) return
    this.sparks.create(point, gold, n, power)
    this.flare.color.set(gold ? 0xffb242 : 0xff3512)
    this.flare.position.copy(point)
    this.flare.position.y += 0.42
    this.flare.intensity = gold ? 17 : 33
  }
  update(game: Duel, dt: number, time: number) {
    this.shake *= Math.exp(-dt * 11)
    this.pain = Math.max(0, this.pain - dt * 1.68)
    this.flare.intensity *= Math.exp(-dt * 11)
    this.sparks.step(dt)
    const { player, enemy, hazards } = game
    for (const [hazard, mesh] of this.zones) {
      if (!hazards.includes(hazard)) {
        this.scene.remove(mesh)
        mesh.material.dispose()
        mesh.geometry.dispose()
        this.zones.delete(hazard)
      }
    }
    for (const h of hazards) {
      let mesh = this.zones.get(h)
      const wave = h.kind === 'wave'
      if (!mesh) {
        mesh = new T.Mesh(
          new T.PlaneGeometry(6, 6),
          new T.ShaderMaterial({
            ...blend,
            vertexShader,
            fragmentShader: fireShader,
            uniforms: { time: { value: 0 }, progress: { value: 0 }, wave: { value: wave } },
          }),
        )
        this.scene.add(mesh)
        mesh.position.copy(h.origin)
        mesh.position.y = 0.042
        mesh.rotation.x = -PI / 2
        this.zones.set(h, mesh)
      }
      mesh.material.uniforms.progress.value = h.life / h.duration
      mesh.material.uniforms.time.value = time
      if (wave) {
        const r = h.life * 8.3
        mesh.scale.setScalar(r / 2.8)
        for (let j = 0; j < 15; j++) {
          const a = random() * tau
          this.sparks.create(
            h.origin.clone().add(v(Math.sin(a) * r, 0.05, Math.cos(a) * r)),
            false,
            1,
            1.94,
          )
        }
      }
    }
    ;[player, enemy].forEach((actor, i) => {
      const { mesh, mat } = this.trails[i],
        { t, hit, pose, combo } = actor
      const ult = pose === 'ultimate',
        vertical = pose === 'slam' || (!i && combo === 2 && !ult)
      const f = (t - hit) / (ult ? 0.66 : i ? 0.32 : 0.58) + 0.5
      mesh.visible = (pose === 'slash' || ult || pose === 'slam' || pose === 'sweep') && f > 0 && f < 1
      if (!mesh.visible) return
      mesh.position.copy(actor.pos)
      mesh.rotation.y = actor.angle
      mat.uniforms.intensity.value = Math.sin(f * PI) ** 0.51 * (ult ? 1.46 : 0.89)
      const pos = mesh.geometry.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const u = (j % 55) / 54,
          w = Math.floor(j / 55) / 3
        const r = ult ? 1.04 + w * 2.5 : i ? 1.87 + w * 1.91 : 0.83 + w * 1.53
        const a =
          (i || combo === 1 ? -1 : 1) * ((f - 0.51) * 4.34 + (u - 0.55) * 2.55) * (ult ? 1.94 : 1)
        const y = ult ? 1.02 + 0.25 * Math.sin(a) : i ? 1.32 : 1.17 + 0.41 * Math.sin(a)
        if (vertical) {
          const angle = (f - 0.57) * 3.91 + (u - 0.49) * 2.13
          pos.setXYZ(
            j,
            0.32 * Math.sin(angle),
            Math.max(0.06, y - Math.sin(angle) * r),
            Math.cos(angle) * r,
          )
        } else pos.setXYZ(j, Math.sin(a) * r, y, Math.cos(a) * r)
      }
      pos.needsUpdate = true
    })
  }
}
