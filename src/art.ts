import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const PI = Math.PI,
  tau = 2 * PI
export type Vec = [number, number, number]
type Parent = T.Object3D
export const v = (...p: Vec) => new T.Vector3(...p)
export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x))
let seed = 7648382
export function random() {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
declare global {
  interface Window {
    ledangMaps?: Record<string, string>
  }
}
const embeddedMaps = window.ledangMaps
const loader = new T.TextureLoader()
export function texture(name: string, color = true) {
  const t = loader.load(embeddedMaps?.[name] ?? '/' + name + '.webp')
  if (color) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
const patina = texture('alloy'),
  etch = texture('etch', false)
export function metal(color: number, metallic = 0.57, roughness = 0.43, rim = true) {
  const m = new T.MeshStandardMaterial({
    color,
    metalness: metallic,
    roughness,
    map: patina,
    normalMap: etch,
    normalScale: new T.Vector2(0.53, 0.53),
    side: T.DoubleSide,
  })
  if (rim)
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eye=vViewPosition/max(length(vViewPosition),.0001);
      float fr=pow(clamp(1.-dot(normal,eye),0.,1.),3.);
      vec3 key=vec3(1.,.45,.13)*(.08+clamp(dot(normal,normalize(vec3(-.8,.5,.1))),0.,1.)*1.65);
      outgoingLight+=fr*(key+vec3(.15,.21,.37)*max(0.,normal.x));
      #include <opaque_fragment>`,
      )
    }
  return m
}
export function basic(r: number, g: number, b: number) {
  return new T.MeshBasicMaterial({ color: new T.Color(r, g, b), side: T.DoubleSide })
}
export const bronze = metal(0xc58137, 0.65),
  gold = metal(0xffcc65, 0.6, 0.32),
  steel = metal(0x535063, 0.71, 0.34),
  iron = metal(0x34303c, 0.6),
  hide = metal(0x44211a, 0.1),
  black = metal(0x17151e, 0.18),
  red = metal(0xbe1320, 0.1, 0.69),
  wine = metal(0x730e19, 0.14),
  skin = metal(0xc67147, 0.04, 0.72),
  fire = basic(4.8, 0.31, 0.015),
  hot = basic(5.8, 1.6, 0.08),
  shine = basic(4, 2.1, 0.27)
export function group(parent: Parent, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
export function shape(parent: Parent, mat: T.Material, geo: T.BufferGeometry, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, mat)
  parent.add(mesh)
  mesh.position.set(x, y, z)
  return mesh
}
const unitSphere = new T.SphereGeometry(1, 16, 10),
  cube = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry()
export function ball(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const o = shape(p, m, unitSphere, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function jewel(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const o = shape(p, m, gem, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function box(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const o = shape(p, m, cube, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cyl(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  rt = r,
  n = 12,
) {
  return shape(p, m, new T.CylinderGeometry(rt, r, h, n), x, y, z)
}
export function torus(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
  flat = false,
) {
  const o = shape(p, m, new T.TorusGeometry(r, t, 6, 24), x, y, z)
  if (flat) o.rotation.x = PI / 2
  return o
}
export function surface(nx: number, ny: number, fn: (u: number, v: number) => Vec) {
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny
      pos.push(...fn(u, v))
      uv.push(u, v)
      const a = j * (nx + 1) + i,
        b = a + nx + 1
      if (i < nx && j < ny) ix.push(a, a + 1, b, b, a + 1, b + 1)
    }
  const g = new T.BufferGeometry()
  g.setIndex(ix)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
// Each row describes a horizontal section: elevation, radii, and optional center offset.
export type Row = [number, number, number?, number?, number?]
export function form(p: Parent, m: T.Material, rows: Row[], fold = 0, n = 24) {
  return shape(
    p,
    m,
    surface(n, rows.length - 1, (u, t) => {
      const [y, w, d = w, x = 0, z = 0] = rows[Math.round(t * (rows.length - 1))],
        a = u * tau
      const r = 1 + fold * (Math.sin(a * 9 + 3 * t) * 0.65 + Math.sin(a * 13 - 2 * t) * 0.35)
      return [x + Math.sin(a) * w * r, y, z + Math.cos(a) * d * r]
    }),
  )
}
// Tapered curved ridges, horns, trim, and streams of molten rock.
export function sweep(
  p: Parent,
  m: T.Material,
  pts: Vec[],
  r: number,
  end = r,
  n = 7,
  steps = (pts.length - 1) * 3,
) {
  const path = new T.CatmullRomCurve3(pts.map((a) => v(...a)))
  const frame = path.computeFrenetFrames(steps, false)
  const geo = surface(n, steps, (u, t) => {
    const k = Math.round(steps * t),
      angle = u * tau,
      width = r + (end - r) * t
    return path
      .getPointAt(t)
      .addScaledVector(frame.normals[k], Math.cos(angle) * width)
      .addScaledVector(frame.binormals[k], Math.sin(angle) * width)
      .toArray()
  })
  return shape(p, m, geo)
}
// Batch rigid parts in the local frame of each joint.
export function batch(root: T.Group, shadow = true) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    if (!parts.has(o.material)) parts.set(o.material, [])
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
    parts.get(o.material)!.push(g)
  })
  root.clear()
  for (const [m, geos] of parts) {
    const o = shape(root, m, mergeGeometries(geos))
    o.castShadow = shadow
    o.receiveShadow = shadow
  }
  return root
}
export function canvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export const halo = canvas(128, 128, (c) => {
  const a = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, t] of [
    [0, 1],
    [0.12, 0.78],
    [0.33, 0.36],
    [0.64, 0.08],
    [1, 0],
  ])
    a.addColorStop(p, 'rgba(255,255,255,' + t + ')')
  c.fillStyle = a
  c.fillRect(0, 0, 128, 128)
})
export function glow(
  p: Parent,
  x: number,
  y: number,
  z: number,
  size: number,
  color: number,
  alpha: number,
) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color,
      opacity: alpha,
    }),
  )
  p.add(o)
  o.position.set(x, y, z)
  o.scale.setScalar(size)
  return o
}
export function shadow(p: Parent, w: number, d: number, x = 0, z = 0) {
  const o = shape(
    p,
    new T.MeshBasicMaterial({
      map: halo,
      color: 0x030007,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
    }),
    new T.PlaneGeometry(w, d),
    x,
    0.017,
    z,
  )
  o.rotation.x = -PI / 2
  return o
}
