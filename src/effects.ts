import * as T from 'three'
import { clamp, PI, random, tau, shape, surface, v } from './art'
import { blows, guardTime, type Duel, type Hazard, type Signal } from './duel'

const vertexShader = `
 varying vec2 xy;
 void main(){
   xy=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const blend = {
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
}
// In screen space, one soft capsule protects Tuah from foreground trails
// and bloom without dimming the ground signals he needs to see.
export const silhouette = {
  spine: { value: new T.Vector4() },
  viewport: { value: new T.Vector2() },
}
export const silhouetteShader = `
  uniform vec4 spine;
  uniform vec2 viewport;
  float impactMask(vec2 pixel) {
    vec2 axis = spine.zw - spine.xy;
    vec2 offset = pixel - spine.xy;
    float along = clamp(dot(offset,axis)/max(dot(axis,axis),1.),0.,1.);
    float dist = length(offset-along*axis)/max(length(axis),1.);
    return mix(.18,1.,smoothstep(.13,.41,dist));
  }`
const polar = `
  float angleOf(vec2 p) {
    return atan(p.y, abs(p.x) < .000001 ? .000001 : p.x);
  }`
// The outer songket border is the damage boundary. The inner band catches
// up to it on impact, even during hit stop and slow motion.
function sector() {
  return new T.Mesh(
    new T.PlaneGeometry(2, 2).rotateX(-PI / 2),
    new T.ShaderMaterial({
      ...blend,
      vertexShader,
      uniforms: { arc: { value: 0 }, progress: { value: 0 }, locked: { value: 0 } },
      fragmentShader: `
        ${polar}
        varying vec2 xy;
        uniform float arc, progress, locked;
        void main() {
          vec2 p = (xy-.5)*vec2(2.,-2.);
          float r = length(p);
          float a = abs(angleOf(p.yx));
          if (r>1. || a>arc) discard;
          float edge = min(1.-r, (arc-a)*r);
          float thread = abs(fract(a/max(arc,.001)*ceil(arc*7.)+.5)-.5);
          float diamonds = abs(thread+abs(r-.925)*6.5-.34);
          float motif = 1.-smoothstep(.03,.12,diamonds);
          float band = exp(-abs(r-progress)*48.);
          float hem = exp(-edge*95.)+.42*exp(-abs(edge-.031)*160.);
          vec3 ink = mix(vec3(3.4,.22,.022),vec3(3.6,2.27,.42),locked);
          float strength = .055 + .061*progress + .16*motif + .54*band + .81*hem;
          gl_FragColor = vec4(ink,strength*smoothstep(.08,.28,r));
        }`,
    }),
  )
}

// Eight folded petals open at the point of contact, facing the camera.
function blossom() {
  return new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      ...blend,
      uniforms: { ...silhouette, age: { value: 1 }, dye: { value: new T.Color() } },
      vertexShader: `
        varying vec2 p;
        uniform float age;
        void main() {
          p = position.xy;
          vec4 center = modelViewMatrix*vec4(0.,0.,0.,1.);
          center.xy += p*(.36+.88*(1.-pow(clamp(1.-age,0.,1.),3.)));
          gl_Position = projectionMatrix*center;
        }`,
      fragmentShader: `
        ${polar}
        ${silhouetteShader}
        varying vec2 p;
        uniform float age;
        uniform vec3 dye;
        void main() {
          float r=length(p);
          float a=angleOf(p)+age*.24;
          float fold=abs(fract(a*1.27324+.5)-.5);
          float petal=abs(r-.56)+fold*.74;
          float filigree=exp(-abs(petal-.27)*58.)+.62*exp(-abs(petal-.19)*74.);
          float rings=exp(-abs(r-.39)*102.)+exp(-abs(r-.71)*89.);
          float ray=exp(-abs(p.y)*85.)*(1.-smoothstep(.0,1.,r));
          float flash=exp(-r*9.)+ray+.65*exp(-fold*32.)*(1.-smoothstep(.12,.76,r));
          float strength=(1.-age)*(.38*filigree+.24*rings+flash*(1.-age));
          gl_FragColor=vec4(dye, strength*impactMask(gl_FragCoord.xy));
        }`,
    }),
  )
}
const fireShader = `
 ${polar}
 varying vec2 xy;
 uniform float time, progress;
 uniform bool wave;
 void main(){
   vec2 p=(xy-.5)*vec2(6.,-6.);
   float dist=max(p.y-1.35,abs(p.x)*.8660254-p.y*.5-1.35);
   float pulse=.66+.23*sin(time*17.);
   float a=angleOf(p);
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
    uniforms: { ...silhouette, intensity: { value: 1 }, golden: { value: golden } },
    fragmentShader: `
    ${silhouetteShader}
    varying vec2 xy;uniform float intensity;uniform bool golden;
    void main(){
      // MSAA interpolates at pixel centers that can lie outside the ribbon.
      vec2 uv=clamp(xy,0.,1.);
      float fade=pow(uv.x,.72)*(1.-smoothstep(.89,1.,uv.x))*intensity;
      float d=abs(uv.y-.81);
      float strands=pow(clamp(.5+.5*cos(81.*uv.y-4.*uv.x),0.,1.),5.);
      float glow=.79*exp(-d*9.)+.17*exp(-d*2.4)+.12*strands;
      vec3 c=golden?vec3(3.1,1.47,.083):vec3(3.8,.217,.009);
      c+=vec3(2.1,2.7,1.24)*exp(-d*57.);
      gl_FragColor=vec4(c,fade*glow*smoothstep(0.,.29,uv.y)*impactMask(gl_FragCoord.xy));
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
      q.vel.set(r * Math.cos(a), power * (random() * 1.4 - (gold ? 0.09 : 0.27)), r * Math.sin(a))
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
      // Rapidly cool the gold shower as it leaves contact and falls to the paving.
      const heat = q.gold ? f * (0.24 + 0.76 * Math.exp(-q.age * 10)) * clamp(q.pos.y * 2) : f
      for (const ix of [0, 1, 2, 2, 1, 3]) {
        const end = ix < 2 ? 0 : -0.044 * f,
          side = (ix % 2 === 0 ? -1 : 1) * 0.016 * f
        this.data[count++] = q.pos.x + q.vel.x * end + side
        this.data[count++] = q.pos.y + q.vel.y * end - side * 0.61
        this.data[count++] = q.pos.z + q.vel.z * end + side * 0.87
        this.data[count++] = heat * 4.91
        this.data[count++] = heat * (q.gold ? 2.79 : 0.64)
        this.data[count++] = heat * (q.gold ? 0.68 : 0.012)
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
  sector = sector()
  blossom = blossom()
  trails: ReturnType<typeof ribbon>[]
  constructor(readonly scene: T.Scene) {
    this.sparks = new BurstPool(scene)
    scene.add(this.flare, this.sector, this.blossom)
    this.trails = [ribbon(scene, true), ribbon(scene, false)]
  }
  trigger(kind: Signal, p: T.Vector3) {
    const point = p.clone()
    let gold = false,
      n = 0,
      power = 4,
      bump = 0
    switch (kind) {
      case 'balas':
      case 'mend':
      case 'parry':
        gold = true
        n = kind === 'mend' ? 24 : 86
        power = kind === 'mend' ? 2 : 6
        point.y = kind === 'mend' ? 0.95 : 1.4
        bump = kind === 'mend' ? 0 : 0.083
        this.blossom.position.copy(point)
        this.blossom.material.uniforms.age.value = 0
        this.blossom.material.uniforms.dye.value
          .set(kind === 'mend' ? 0x68ffc9 : kind === 'balas' ? 0xffe5ac : 0xffc452)
          .multiplyScalar(2.65)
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
    this.flare.color.set(kind === 'mend' ? 0x3affbb : gold ? 0xffb242 : 0xff3512)
    this.flare.position.copy(point)
    this.flare.position.y += 0.42
    this.flare.intensity = gold ? 6 : 23
  }
  update(game: Duel, dt: number, time: number) {
    this.shake *= Math.exp(-dt * 11)
    this.pain = Math.max(0, this.pain - dt * 1.68)
    this.flare.intensity *= Math.exp(-dt * 11)
    this.sparks.step(dt)
    const { player, enemy, hazards } = game
    const age = this.blossom.material.uniforms.age
    age.value = Math.min(1, age.value + dt * 2.65)
    this.blossom.visible = age.value < 1
    const incoming = game.incoming
    this.sector.visible = !!incoming
    if (incoming) {
      const blow = blows[incoming]
      this.sector.position.copy(enemy.pos)
      this.sector.position.y = 0.047
      this.sector.rotation.y = enemy.angle
      this.sector.scale.setScalar(blow.reach)
      const uniforms = this.sector.material.uniforms
      uniforms.arc.value = Math.acos(blow.cosine)
      uniforms.progress.value = enemy.t / enemy.hit
      uniforms.locked.value = Number(enemy.untilHit <= guardTime)
    }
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
      const balas = pose === 'balas',
        ult = pose === 'ultimate',
        vertical = pose === 'slam' || (!i && combo === 2 && !ult)
      const f = (t - hit) / (ult ? 0.66 : i ? 0.32 : 0.58) + 0.5
      mesh.visible =
        (pose === 'slash' || balas || ult || pose === 'slam' || pose === 'sweep') && f > 0 && f < 1
      if (!mesh.visible) return
      mesh.position.copy(actor.pos)
      mesh.rotation.y = actor.angle
      mat.uniforms.intensity.value = Math.sin(f * PI) ** 0.51 * (ult || balas ? 1.46 : 0.89)
      const pos = mesh.geometry.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const u = (j % 55) / 54,
          w = Math.floor(j / 55) / 3
        const r = ult ? 1.04 + w * 2.5 : i ? 1.87 + w * 1.91 : 0.83 + w * 1.53
        const a =
          (i || combo === 1 ? -1 : 1) * ((f - 0.51) * 4.34 + (u - 0.55) * 2.55) * (ult ? 1.94 : 1)
        const y = ult ? 1.02 + 0.25 * Math.sin(a) : i ? 1.32 : 1.17 + 0.41 * Math.sin(a)
        if (balas) {
          const arc = (f - 0.48) * 3.6 + (u - 0.52) * 2.25
          const sweep = r * Math.sin(arc)
          pos.setXYZ(j, sweep * 0.72, Math.max(0.04, 1.23 + sweep * 0.69), r * Math.cos(arc))
        } else if (vertical) {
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
