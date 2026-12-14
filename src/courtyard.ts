import * as T from 'three'
import {
  PI,
  tau,
  group,
  jewel,
  box,
  torus,
  cyl,
  shape,
  sweep,
  surface,
  batch,
  metal,
  basic,
  bronze,
  gold,
  iron,
  hot,
  random,
  glow,
  texture,
  canvas,
  halo,
} from './art'

const timber = metal(0x52251b, 0.08, 0.72, false),
  tile = metal(0x282435, 0.35, 0.55, false),
  stone = metal(0x45414e, 0.09, 0.77, false),
  windows = basic(3.5, 0.79, 0.078)
const banner = canvas(384, 1024, (c) => {
  const bg = c.createLinearGradient(0, 0, 384, 900)
  bg.addColorStop(0, '#75051b')
  bg.addColorStop(0.59, '#d21720')
  bg.addColorStop(1, '#640518')
  c.fillStyle = bg
  c.fillRect(0, 0, 384, 1024)
  c.fillStyle = c.strokeStyle = '#e6a247'
  c.lineWidth = 5
  for (const e of [12, 23]) c.strokeRect(e, e, 384 - e * 2, 1024 - e * 2)
  c.translate(192, 412)
  for (let i = 0; i < 2; i++) {
    c.scale(-1, 1)
    for (let j = 0; j < 8; j++) {
      c.beginPath()
      c.moveTo(-168, -412 + j * 26)
      c.lineTo(-145, -398 + j * 26)
      c.lineTo(-168, -384 + j * 26)
      c.stroke()
    }
    const pattern = new Path2D(
      'M0 -266 Q18 -208 54 -176 L24 -181 Q45 -106 124 -121 C138 -55 86 -45 74 -64 Q70 -28 123 -46 Q128 34 53 74 Q31 90 0 180 L11 92 Q34 39 60 30 C94 10 64 -24 43 -4 L40 19 Q16 3 41 -32 Q58 -58 38 -111 L26 -79 Q-6 -124 0 -266Z',
    )
    c.fill(pattern)
    c.stroke(
      new Path2D(
        'M0 -304 Q52 -185 150 -155 Q163 9 97 65 Q51 100 0 267 M0 312 L56 256 L0 417 M0 385 L109 286 L0 497',
      ),
    )
    c.fill(new Path2D('M0 -65 L19 -18 L0 56 Z M0 222 L14 263 L0 309 Z'))
  }
  for (let j = 0; j < 12700; j++)
    c.clearRect(random() * 384 - 192, random() * 1024 - 412, random() * 2, random() * 5)
})
const silk = new T.MeshStandardMaterial({
  map: banner,
  side: T.DoubleSide,
  roughness: 0.74,
  alphaTest: 0.5,
})
const noiseGLSL = `
float hash(vec2 p){return fract(sin(dot(p,vec2(67.13,19.49)))*48948.2);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`
const flameShader = new T.ShaderMaterial({
  uniforms: { time: { value: 0 } },
  vertexShader: `varying vec2 coord; varying float id;
  void main(){coord=uv;id=modelMatrix[3].x*7.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec2 coord; varying float id; uniform float time;
  ${noiseGLSL}
  void main(){
    vec2 uv=coord;vec2 uv2=vec2(uv.x*5.+id,uv.y*3.-time*3.5);
    float n=noise(uv2)+noise(uv2*2.5)*.48+noise(uv2*5.5)*.18;
    float a=abs(uv.x-.5+(n-.87)*.124+uv.y*.13);
    float f=(n-.38)*.42+(.59-uv.y)-a*2.3;
    vec3 col=mix(vec3(2.8,.082,.001),vec3(5.,1.2,.018),smoothstep(.01,.38,f));
    col=mix(col,vec3(6.,4.,.58),smoothstep(.36,.81,f));
    gl_FragColor=vec4(col,smoothstep(.0,.23,f)*smoothstep(0.,.18,uv.y));
  }`,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
})

function palace(g: T.Group, levels: number) {
  box(g, timber, 0, -0.22, 0, 8, 6, 5)
  for (let j = 0; j < levels; j++) {
    const r = group(g, 0, 2.6 + j * 2.27)
    const w = 6 - j * 1.14
    for (let i = -4; i <= 4; i++) {
      box(r, timber, i * w * 0.19, -0.82, 2, 0.23, 2.31, 0.26)
      for (let a = 0; a < 3; a++)
        box(r, windows, i * w * 0.19 + 0.16 + a * 0.092, -0.56, 2.04, 0.059, 0.65, 0.04)
    }
    box(r, timber, 0, -0.03, 0, w * 1.9, 0.48, 4.25)
    for (const s of [-1, 1]) {
      const point = (a: number, t: number): [number, number, number] => [
        a * (w - (1 - t) * 1.53),
        2.19 * (1 - t) ** 2 + Math.pow(a, 6) * (0.966 + t * 0.28),
        s * t * 3.62,
      ]
      shape(
        r,
        tile,
        surface(28, 9, (u, t) => point(u * 2 - 1, t)),
      )
      for (const q of [0, 0.96, 1]) {
        sweep(
          r,
          q === 0.96 ? bronze : timber,
          Array.from({ length: 15 }, (_, i) => point(i / 7 - 1, q)),
          0.119,
          0.119,
          5,
          22,
        )
      }
      for (let i = 0; i <= 13; i++)
        sweep(
          r,
          timber,
          [point(i / 6.5 - 1, 0), point(i / 6.5 - 1, 0.42), point(i / 6.5 - 1, 1)],
          0.037,
          0.035,
          4,
          5,
        )
      for (const edge of [-1, 1]) {
        sweep(
          r,
          bronze,
          [
            point(edge, 0),
            point(edge, 0.45),
            point(edge, 1),
            [edge * (w + 0.32), 1.78, s * 3.91],
            [edge * (w + 0.45), 2.51, s * 4.07],
          ],
          0.137,
          0.015,
        )
        sweep(
          r,
          timber,
          [point(edge, 0), [edge * (w - 0.98), 3.47, 0], [edge * (w - 0.65), 4.42, 0]],
          0.214,
          0.01,
        )
      }
    }
    for (let j = -1; j <= 1; j++)
      cyl(r, bronze, j * 0.64, 2.42, 0, 0.119, j === 0 ? 2.12 : 0.97, 0.003, 6)
  }
}
function pillar(p: T.Group, h: number) {
  for (const [y, r, d, r2] of [
    [0.26, 0.77, 0.61, 0.73],
    [0.59, 0.71, 0.18, 0.54],
    [0.73, 0.55, 0.16, 0.53],
    [h * 0.5 + 0.34, 0.39, h - 0.72, 0.316],
    [h - 0.47, 0.48, 0.19, 0.55],
    [h - 0.24, 0.57, 0.27, 0.61],
    [h, 0.66, 0.18, 0.69],
    [h + 0.22, 0.48, 0.19, 0.37],
    [h + 0.44, 0.39, 0.47, 0.106],
  ]) {
    cyl(p, y === h * 0.5 + 0.34 ? timber : stone, 0, y, 0, r, d, r2, 8)
  }
  for (const y of [1.02, 1.14, 1.54, h - 0.88, h - 0.73, h - 0.27, h + 0.07])
    cyl(p, bronze, 0, y, 0, y > h - 0.3 ? 0.697 : 0.441, 0.058, undefined, 8)
  for (let i = 0; i < 8; i++) {
    const t = group(p)
    t.rotation.y = (i * tau) / 8 + PI / 8
    box(t, bronze, 0, h * 0.5, 0.327, 0.031, h - 2, 0.06)
    for (const y of [1.38, h - 1.17]) {
      jewel(t, bronze, 0, y, 0.346, 0.152, 0.464, 0.063)
      jewel(t, timber, 0, y, 0.364, 0.119, 0.351, 0.071)
      jewel(t, gold, 0, y, 0.424, 0.041, 0.14, 0.025)
    }
    sweep(
      t,
      timber,
      [
        [0, h - 0.65, 0.363],
        [0, h + 0.08, 0.68],
        [0, h + 0.451, 0.821],
        [0, h + 0.791, 0.777],
      ],
      0.134,
      0,
      5,
      6,
    )
  }
  jewel(p, bronze, 0, h + 0.91, 0, 0.204, 0.789, 0.204)
}
export class Court {
  sky: T.Mesh
  eclipse = { value: 0 }
  flags: T.Mesh[] = []
  flames: T.Sprite[] = []
  sparks: T.Points
  rotors: T.Group[] = []
  floor: T.MeshStandardMaterial
  constructor(scene: T.Scene) {
    scene.fog = new T.FogExp2(0x664752, 0.023)
    const map = texture('ledang')
    map.wrapT = T.ClampToEdgeWrapping
    this.sky = shape(
      scene,
      new T.MeshBasicMaterial({ map, fog: false, color: 0xffe4c8, side: T.DoubleSide }),
      surface(144, 1, (u, t) => {
        const a = (u - 0.5) * tau
        return [Math.sin(a) * 84, (84 * (t - 0.39) * 1560 * tau) / 8192, -Math.cos(a) * 84]
      }),
    )
    ;(this.sky.material as T.MeshBasicMaterial).onBeforeCompile = (s) => {
      s.uniforms.eclipse = this.eclipse
      s.fragmentShader =
        'uniform float eclipse;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float sun=length((vMapUv-vec2(.478832,.527067))*vec2(6.2831853,1.196505));
      diffuseColor.rgb+=vec3(2.4,1.37,.63)*(1.-smoothstep(.038,.042,sun))+.45*vec3(1.,.62,.25)*exp(-7.*sun);
      float shadow=length((vMapUv-vec2(.478832+.02*(1.-eclipse),.527067))*vec2(6.2831853,1.196505));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.92,.32,.37),eclipse);
      diffuseColor.rgb+=eclipse*vec3(4.,.49,.03)*exp(-90.*abs(sun-.041));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.004,.015),1.-smoothstep(.035*eclipse,.039*eclipse+.0001,shadow));`,
        )
    }
    this.sky.renderOrder = -1
    this.floor = new T.MeshStandardMaterial({
      color: 0x767483,
      map: texture('paving'),
      normalMap: texture('relief', false),
      normalScale: new T.Vector2(0.74, 0.74),
      metalness: 0.19,
      roughness: 0.64,
      emissive: 0xffffff,
      emissiveMap: texture('magma'),
      emissiveIntensity: 2.3,
    })
    const floor = shape(scene, this.floor, new T.CircleGeometry(12, 144))
    floor.rotation.x = -PI / 2
    floor.receiveShadow = true
    const outer = group(scene)
    cyl(outer, stone, 0, -0.84, 0, 12, 1.66, 12, 112)
    for (const r of [11.12, 11.26, 11.88]) torus(outer, bronze, 0, 0, 0, r, 0.045, true)
    for (let i = 0; i < 12; i++) {
      if (i % 3 === 0) continue
      const a = (tau * i) / 12 + (i % 3 === 1 ? 0.24 : -0.24),
        t = group(scene, Math.sin(a) * 29, -5.25, -Math.cos(a) * 29)
      t.rotation.y = -a
      const k = i % 2 ? 1.52 : 1.28
      t.scale.setScalar(k)
      palace(t, i % 2 ? 3 : 2)
      batch(t, false)
    }
    for (let j = 0; j < 165; j++) {
      const a = random() * tau,
        r = 11.1 - random() ** 4 * 8
      const o = shape(
        outer,
        stone,
        new T.DodecahedronGeometry(0.02 + random() ** 3 * 0.14),
        r * Math.cos(a),
        0.01,
        r * Math.sin(a),
      )
      o.scale.y = random() * 0.67 + 0.34
      o.rotation.y = a
    }
    batch(outer, false)
    for (let i = 0; i < 16; i++) {
      const a = PI / 16 + (i * PI) / 8
      const hub = group(scene, Math.sin(a) * 11.49, 0, -Math.cos(a) * 11.49)
      this.rotors.push(hub)
      hub.rotation.y = -a
      const details = group(hub)
      for (let j = -2; j <= 2; j++) {
        box(details, stone, j * 0.891, 0.27, 0, 0.886, 0.529, 0.55)
        box(details, timber, j * 0.891, 0.594, 0, 0.87, 0.12, 0.602)
        jewel(details, bronze, j * 0.891, 0.326, 0.246, 0.184, 0.209, 0.067)
      }
      const tall = i % 4 === 1 || i % 4 === 2
      if (tall) {
        const sign = i % 4 === 1 ? -1 : 1
        pillar(details, 5.88)
        const bar = group(details, sign * 0.646, 5.61, 0.481)
        bar.rotation.z = PI / 2
        cyl(bar, bronze, 0, 0, 0, 0.052, 2.89)
        jewel(bar, gold, 0, -1.44 * sign, 0, 0.107, 0.26, 0.118)
        const flag = shape(
          hub,
          silk,
          surface(24, 36, () => [0, 0, 0]),
          sign * 1.113,
          5.55,
          0.515,
        )
        flag.frustumCulled = false
        this.flags.push(flag)
      } else {
        cyl(details, stone, 0, 0.621, 0, 0.468, 1.242, 0.361, 8)
        for (const y of [0.58, 0.87, 1.18]) cyl(details, bronze, 0, y, 0, 0.424, 0.113, 0.424, 8)
      }
      const brazier = group(details, 0, 0, tall ? 1.67 : 1.11)
      for (const [y, r, h, r2] of [
        [0.13, 0.56, 0.26, 0.456],
        [0.49, 0.354, 0.51, 0.254],
        [0.79, 0.336, 0.211, 0.394],
        [1.04, 0.282, 0.426, 0.191],
        [1.275, 0.298, 0.193, 0.622],
        [1.43, 0.55, 0.13, 0.671],
      ]) {
        cyl(brazier, y < 0.72 ? stone : iron, 0, y, 0, r, h, r2, 10)
        cyl(brazier, bronze, 0, y + h * 0.45, 0, r2 + 0.023, 0.042, r2 + 0.023, 10)
      }
      for (let j = 0; j < 10; j++) {
        const t = group(brazier)
        t.rotation.y = (j * tau) / 10
        jewel(t, bronze, 0, 1.434, 0.581, 0.087, 0.196, 0.094).rotation.x = 0.417
      }
      cyl(brazier, hot, 0, 1.48, 0, 0.488, 0.032)
      batch(details, false)
      const z = tall ? 1.67 : 1.11
      shape(hub, flameShader, new T.PlaneGeometry(1.63, 1.89), 0, 2.01, z)
      this.flames.push(glow(hub, 0, 1.9, z + 0.16, 5.76, 0xff590e, 0.78))
      glow(hub, 0, 1.63, z + 0.11, 1.72, 0xffaa1f, 1)
      const pool = shape(
        hub,
        new T.MeshBasicMaterial({
          color: 0xff4a05,
          map: halo,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          opacity: 0.38,
        }),
        new T.PlaneGeometry(4.71, 6.26),
        0,
        0.021,
        z + 0.8,
      )
      pool.rotation.x = -PI / 2
    }
    const count = 1340,
      data = []
    for (let i = 0; i < count; i++)
      data.push(27 * (random() - 0.5), random() * 10, 27 * (random() - 0.5))
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(data, 3))
    this.sparks = new T.Points(
      geo,
      new T.ShaderMaterial({
        uniforms: { time: { value: 0 }, scale: { value: 1 } },
        vertexShader: `
      uniform float time,scale; varying float power;
      void main(){
        float id=position.z*11.;
        vec3 p=position;p.y=mod(p.y+time*(.3+.16*sin(id)),10.);
        p.x+=sin(id+time*.64)*.91;p.z+=sin(id+time*.53)*.64;
        vec4 view=modelViewMatrix*vec4(p,1.);
        power=(.54+.46*cos(id*4.+time*2.1))*(1.-smoothstep(5.,10.,p.y));
        gl_PointSize=clamp(scale*(.52+.47*sin(id))/max(-view.z,.001),1.,16.);
        gl_Position=projectionMatrix*view;
      }`,
        fragmentShader: `varying float power;void main(){
        vec2 p=gl_PointCoord-.5;p.x+=p.y*.43;p.x*=1.81;
        gl_FragColor=vec4(3.,.78,.1,power*(1.-smoothstep(.11,.49,length(p))));
      }`,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(this.sparks)
  }
  update(t: number, cam: T.Camera, eclipse: number, target: T.Vector3) {
    this.eclipse.value = eclipse
    this.sky.position.copy(cam.position)
    // Remove obstructions from the camera path when the player is backed against it.
    const line = new T.Line3(cam.position, target)
    const nearest = new T.Vector3()
    for (const hub of this.rotors) {
      line.closestPointToPoint(hub.position, true, nearest)
      const d = hub.position.distanceTo(nearest)
      hub.visible = d > 3.65 || nearest.distanceTo(target) < 0.95
    }
    flameShader.uniforms.time.value = t
    this.flames.forEach(
      (f, j) => (f.material.opacity = 0.78 + 0.081 * Math.sin(j + t * 14) + 0.046 * Math.cos(t * 21)),
    )
    this.flags.forEach((flag, j) => {
      const attr = flag.geometry.attributes.position
      for (let i = 0; i < attr.count; i++) {
        const u = (i % 25) / 24,
          v = 1 - Math.floor(i / 25) / 36
        const wave = Math.sin(v * 5 - t * 2.49 + j + u * 3.21) * v * 0.226
        attr.setXYZ(
          i,
          (u - 0.5) * 1.57 + wave - 0.53 * v,
          -3.44 * v -
            (0.58 - 1.08 * Math.abs(u - 0.5) + 0.09 * Math.sin(u * 47)) * v ** 20 +
            wave * 0.21,
          0.117 * Math.sin(u * 15 + v * 1.51 + t) * (0.5 + v) + wave * 1.35 + 0.22 * v,
        )
      }
      attr.needsUpdate = true
      flag.geometry.computeVertexNormals()
    })
    this.floor.emissiveIntensity = 3.23 + 4.27 * eclipse + Math.sin(t * 2.48) * 0.19
    const m = this.sparks.material as T.ShaderMaterial
    m.uniforms.time.value = t
    m.uniforms.scale.value = innerHeight * 0.089
  }
}
export function lights(scene: T.Scene) {
  const hemi = new T.HemisphereLight(0xb9c7f4, 0xe9947b, 0.55)
  scene.add(hemi)
  const sun = new T.DirectionalLight(0xffbd71, 1.36)
  sun.position.set(-11, 7, -17)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.016
  sun.shadow.bias = -0.0003
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 13,
    bottom: -13,
    near: 0.1,
    far: 45,
  })
  const fill = new T.DirectionalLight(0xa4bdff, 0.76)
  fill.position.set(5, 4, 6)
  scene.add(sun, fill)
  const rim = new T.DirectionalLight(0xff7133, 0.77)
  rim.position.set(7, 3, -8)
  scene.add(rim)
  const data = new Uint16Array(256 * 128 * 4)
  for (let i = 0; i < data.length / 4; i++) {
    const u = (i % 256) / 256,
      y = Math.floor(i / 256) / 128
    const a = Math.exp(-((y - 0.674) ** 2) * 42),
      b = Math.exp(-((y - 0.537) ** 2) * 101)
    const light = 2.8 * Math.sin(u * PI * 7) ** 14
    ;[
      a * (0.63 + light) + b * 2.19 + 0.086,
      a * (0.65 + light) + b * 0.68 + 0.052,
      a * (1 + light) + b * 0.27 + 0.056,
      1,
    ].forEach((x, j) => (data[4 * i + j] = T.DataUtils.toHalfFloat(x)))
  }
  const env = new T.DataTexture(data, 256, 128, T.RGBAFormat, T.HalfFloatType)
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  scene.environment = env
  scene.environmentIntensity = 0.28
  return { sun, hemi, rim }
}
