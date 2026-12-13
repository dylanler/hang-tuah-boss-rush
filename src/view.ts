import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { Court, lights } from './courtyard'
import { Fighter } from './fighters'

export const canvas = document.querySelector('canvas')!
export const scene = new T.Scene()
export const cam = new T.PerspectiveCamera(44, 1, 0.07, 136)
export const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.79
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const gl = renderer.getContext()
const ext = gl.getExtension('WEBGL_debug_renderer_info')
const software = !!ext && /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
if (software) renderer.shadowMap.type = T.BasicShadowMap
const hdr = !!gl.getExtension('EXT_color_buffer_float')
const rt = new T.WebGLRenderTarget(1, 1, {
  type: hdr ? T.HalfFloatType : T.UnsignedByteType,
  samples: software || matchMedia('(pointer:coarse)').matches ? 0 : 4,
})
const composer = new EffectComposer(renderer, rt)
composer.addPass(new RenderPass(scene, cam))
const glow = new UnrealBloomPass(new T.Vector2(512, 256), 0.37, 0.52, 0.89)
composer.addPass(glow)
composer.addPass(new OutputPass())
export const court = new Court(scene)
export const lighting = lights(scene)
export const hero = new Fighter(scene, false),
  boss = new Fighter(scene, true)
// Software WebGL has a very limited pixel budget. Keep the PBR paving and
// actors, but simplify the distant architecture and keep contact shadows in combat.
if (software) {
  lighting.sun.shadow.mapSize.set(1024, 1024)
  lighting.sun.shadow.normalBias = 0.031
  const simple = new Map<T.MeshStandardMaterial, T.MeshLambertMaterial>()
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    const source = o.material
    if (source.map) source.map.anisotropy = source === court.floor ? 4 : 1
    if (source.normalMap) source.normalMap.anisotropy = source === court.floor ? 3 : 1
    if (source === court.floor || o.castShadow || source.alphaTest > 0) return
    if (!simple.has(source)) {
      simple.set(
        source,
        new T.MeshLambertMaterial({
          color: source.color,
          map: source.map,
          side: source.side,
          alphaTest: source.alphaTest,
        }),
      )
    }
    o.material = simple.get(source)
  })
}
let playing = false
export function performanceMode(active: boolean) {
  playing = active
  if (software) {
    renderer.shadowMap.enabled = !active
    resize()
  }
}
export function resize() {
  const w = innerWidth,
    h = innerHeight
  const scale = Math.min(
    devicePixelRatio,
    2,
    Math.sqrt((software ? (playing ? 390000 : 1500000) : 3600000) / (w * h)),
  )
  renderer.setPixelRatio(scale)
  renderer.setSize(w, h)
  composer.setSize(Math.floor(w * scale), Math.floor(h * scale))
  glow.setSize(Math.floor(w * 0.55 * scale), Math.floor(h * 0.55 * scale))
  cam.aspect = w / h
  cam.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()
export function draw(t: number, rage: boolean) {
  court.update(t, cam, rage, hero.root.position)

  composer.render()
}
