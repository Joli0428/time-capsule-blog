// Three.js planet — Figma "AI handoff / Three.js planet & submission tiles":
// - OrthographicCamera, flat pastel colours, thin outline and a solid offset shadow
//   (no realistic material, no gradient sphere)
// - connected hexagon tiles built in a tangent plane with shared corners, subdivided into
//   triangles and projected onto the sphere (BufferGeometry), slightly above the surface
// - one tile per submission; labels sit on the tiles, rotate with them and are hidden
//   behind the globe
// - drag rotates; a click / tap (small movement) opens a tile, picked with a Raycaster
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import Planet, { type Tile } from './Planet'
import { layoutUsername } from '../lib/username'

function planetColors() {
  const css = getComputedStyle(document.documentElement)
  const token = (name: string) => css.getPropertyValue(name).trim()
  return {
    sphere: token('--action-primary'), outline: token('--planet-outline'),
    shadow: token('--planet-shadow'), crater: token('--planet-crater'),
    tileStroke: token('--text-primary'), text: token('--text-primary'),
    tile: { self: token('--tile-lilac'), blush: token('--tile-blush'), white: token('--surface') },
  }
}

// Figma geometry: planet radius 180 px, hexagon 121.244 × 140 px (pointy-top, circumradius 70)
const HEX_R = 70 / 180 // circumradius as arc length on the unit sphere
const HEX_W = Math.sqrt(3) * HEX_R
const ROW = 1.5 * HEX_R
const CELLS: [number, number][] = [
  [0, 0], [-1, 1], [0, 1], [1, 0], [-1, 0], [1, -1], [0, -1],
  [-1, 2], [0, 2], [1, 1], [2, 0], [2, -1], [1, -2], [0, -2], [-1, -1], [-2, 1], [-2, 2], [-2, 0], [2, -2],
]
const DRAG_THRESHOLD = 6 // px — below this a pointer up counts as a click
const TILT = 0.32 // rad, slight forward tilt so the planet reads as a globe
const SWING = 0.6 // rad, how far the idle swing turns left / right
const SWING_PERIOD = 9000 // ms for one full left-right-left swing
const RESUME_AFTER = 3500 // ms of no dragging before the planet turns back and swings again
const RETURN_MS = 1400 // ms to turn back to the front after the user lets go

/** Tangent plane (x, y) around the front point -> sphere of radius r (azimuthal equidistant). */
function toSphere(x: number, y: number, r: number) {
  const d = Math.hypot(x, y)
  if (d < 1e-9) return new THREE.Vector3(0, 0, r)
  const s = Math.sin(d) / d
  return new THREE.Vector3(x * s * r, -y * s * r, Math.cos(d) * r) // -y: screen y goes down
}

function hexCorners(cx: number, cy: number, R: number) {
  return Array.from({ length: 6 }, (_, k) => {
    const a = ((-90 + 60 * k) * Math.PI) / 180 // pointy-top, first corner at the top
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as [number, number]
  })
}

/** Curved hexagon: fan of 6 triangles, each subdivided N times, every vertex projected. */
function hexGeometry(cx: number, cy: number, R: number, r: number, N = 5) {
  const corners = hexCorners(cx, cy, R)
  const pos: number[] = []
  const push = (p: [number, number]) => {
    const v = toSphere(p[0], p[1], r)
    pos.push(v.x, v.y, v.z)
  }
  const lerp = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  for (let k = 0; k < 6; k++) {
    const c: [number, number] = [cx, cy]
    const a = corners[k]
    const b = corners[(k + 1) % 6]
    const P = (i: number, j: number) => lerp(lerp(c, a, i / N), lerp(c, b, i / N), i === 0 ? 0 : j / i)
    for (let i = 0; i < N; i++) {
      for (let j = 0; j <= i; j++) {
        push(P(i, j)); push(P(i + 1, j)); push(P(i + 1, j + 1))
        if (j < i) { push(P(i, j)); push(P(i + 1, j + 1)); push(P(i, j + 1)) }
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

function hexOutline(cx: number, cy: number, R: number, r: number, steps = 10) {
  const corners = hexCorners(cx, cy, R)
  const pts: THREE.Vector3[] = []
  for (let k = 0; k < 6; k++) {
    const a = corners[k]
    const b = corners[(k + 1) % 6]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      pts.push(toSphere(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r))
    }
  }
  pts.push(pts[0].clone())
  return new THREE.BufferGeometry().setFromPoints(pts)
}

function labelTexture(text: string, color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const draw = () => {
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const name = layoutUsername(text, 440, 400, 88)
    ctx.font = `${name.fontSize}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-family')}`
    name.lines.forEach((line, index) => ctx.fillText(line, 256, 256 + (index - (name.lines.length - 1) / 2) * name.lineHeight, 440))
    tex.needsUpdate = true
  }
  draw()
  return { tex, draw }
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export default function Planet3D({ tiles, size = 400 }: { tiles: Tile[]; size?: number }) {
  const mount = useRef<HTMLDivElement>(null)
  const [fallback] = useState(() => !webglAvailable())
  // keep the latest click handlers without rebuilding the scene
  const tilesRef = useRef(tiles)
  useEffect(() => {
    tilesRef.current = tiles
  }, [tiles])
  const tileKey = tiles.map((t) => `${t.key}:${t.label}:${t.tone}`).join('|')

  useEffect(() => {
    const el = mount.current
    if (!el || fallback) return
    let disposed = false
    const COLORS = planetColors()

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(size, size * 1.025)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.touchAction = 'none'

    const scene = new THREE.Scene()
    const cam = new THREE.OrthographicCamera(-1.06, 1.06, 1.06, -1.115, 0.1, 10)
    cam.position.set(0, 0, 5)

    const disposables: { dispose: () => void }[] = []
    const basic = (color: string, extra: THREE.MeshBasicMaterialParameters = {}) => {
      const m = new THREE.MeshBasicMaterial({ color, ...extra })
      disposables.push(m)
      return m
    }

    // solid offset shadow (screen space, does not rotate) — Figma "Planet / Raised silhouette"
    const shadowGeo = new THREE.CircleGeometry(1, 96)
    disposables.push(shadowGeo)
    const shadow = new THREE.Mesh(shadowGeo, basic(COLORS.shadow))
    shadow.position.set(0, -7 / 180, -3)
    scene.add(shadow)

    // rotating globe
    const globe = new THREE.Group()
    globe.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), TILT)
    scene.add(globe)
    const sphereGeo = new THREE.SphereGeometry(1, 96, 64)
    disposables.push(sphereGeo)
    const sphere = new THREE.Mesh(sphereGeo, basic(COLORS.sphere))
    globe.add(sphere)
    // thin outline: slightly larger back-facing shell (inverted hull)
    const outlineGeo = new THREE.SphereGeometry(1.0145, 96, 64)
    disposables.push(outlineGeo)
    scene.add(new THREE.Mesh(outlineGeo, basic(COLORS.outline, { side: THREE.BackSide })))

    // moon-surface craters, placed on the surface so they turn with the globe
    for (const [x, y, rr] of [[-0.65, -0.52, 0.08], [0.78, -0.54, 0.053], [-0.5, 0.65, 0.045], [0.35, 0.82, 0.06], [-0.2, -1.05, 0.05]] as const) {
      const dir = new THREE.Vector3(x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))).normalize()
      const g = new THREE.CircleGeometry(rr, 32)
      disposables.push(g)
      const crater = new THREE.Mesh(g, basic(COLORS.crater))
      crater.position.copy(dir.clone().multiplyScalar(1.002))
      crater.lookAt(dir.clone().multiplyScalar(2))
      globe.add(crater)
    }

    // hexagon tiles
    const shown = tilesRef.current.slice(0, CELLS.length)
    const scale = shown.length > 7 ? 0.62 : 1
    const R = HEX_R * scale
    const raw = shown.map((_, i) => {
      const [q, r] = CELLS[i]
      return [HEX_W * scale * (q + r / 2), ROW * scale * r] as [number, number]
    })
    const mx = raw.length ? raw.reduce((a, p) => a + p[0], 0) / raw.length : 0
    const my = raw.length ? raw.reduce((a, p) => a + p[1], 0) / raw.length : 0
    const hexMeshes: THREE.Mesh[] = []
    const redraws: (() => void)[] = []
    shown.forEach((t, i) => {
      const cx = raw[i][0] - mx
      const cy = raw[i][1] - my
      const g = hexGeometry(cx, cy, R, 1.008)
      disposables.push(g)
      const mesh = new THREE.Mesh(g, basic(COLORS.tile[t.tone], { side: THREE.DoubleSide }))
      mesh.userData.index = i
      globe.add(mesh)
      hexMeshes.push(mesh)

      const og = hexOutline(cx, cy, R, 1.0105)
      disposables.push(og)
      const lm = new THREE.LineBasicMaterial({ color: COLORS.tileStroke })
      disposables.push(lm)
      globe.add(new THREE.Line(og, lm))

      // label on the tile, facing outwards (hidden by depth test when behind the globe)
      const { tex, draw } = labelTexture(t.label, COLORS.text)
      redraws.push(draw)
      disposables.push(tex)
      const pg = new THREE.PlaneGeometry(0.62 * scale, 0.62 * scale)
      disposables.push(pg)
      const label = new THREE.Mesh(pg, basic('#ffffff', { map: tex, transparent: true, depthWrite: false }))
      const n = toSphere(cx, cy, 1).normalize()
      label.position.copy(n.clone().multiplyScalar(1.013))
      label.up.set(0, 1, 0)
      label.lookAt(n.clone().multiplyScalar(3))
      globe.add(label)
    })

    let down: { x: number; y: number; lastX: number; lastY: number; moved: number } | null = null
    // ----- render: on demand, plus a gentle idle swing so the globe reads as 3D -----
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const yAxis = new THREE.Vector3(0, 1, 0)
    const home = globe.quaternion.clone() // front-facing, tilted
    let swingBase = home.clone()
    let swingStart = performance.now()
    let returning: { from: THREE.Quaternion; start: number } | null = null
    let lastInteraction = -Infinity
    let swinging = !reduceMotion
    let frame = 0
    const render = (now: number) => {
      frame = 0
      if (!swinging && !returning && !reduceMotion && !down && now - lastInteraction > RESUME_AFTER) {
        returning = { from: globe.quaternion.clone(), start: now } // turn back to the tiles first
      }
      if (returning) {
        const t = Math.min(1, (now - returning.start) / RETURN_MS)
        const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
        globe.quaternion.slerpQuaternions(returning.from, home, ease)
        if (t === 1) {
          returning = null
          swinging = true
          swingBase = home.clone()
          swingStart = now
        }
      }
      if (swinging) {
        const angle = Math.sin(((now - swingStart) / SWING_PERIOD) * Math.PI * 2) * SWING
        globe.quaternion.copy(swingBase).premultiply(new THREE.Quaternion().setFromAxisAngle(yAxis, angle))
      }
      renderer.render(scene, cam)
      if (swinging || returning || (!reduceMotion && !down)) invalidate()
    }
    const invalidate = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(render)
    }
    const stopSwing = () => {
      swinging = false
      returning = null
      lastInteraction = performance.now()
    }
    invalidate()
    // redraw labels once the Huninn web font has loaded
    document.fonts?.ready.then(() => {
      if (disposed) return
      redraws.forEach((d) => d())
      invalidate()
    })

    // ----- drag to rotate, click to open -----
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()

    const pick = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, cam)
      const hit = raycaster.intersectObjects([sphere, ...hexMeshes], false)[0]
      if (!hit || hit.object === sphere) return null
      return tilesRef.current[hit.object.userData.index as number] ?? null
    }
    const onDown = (ev: PointerEvent) => {
      if (ev.button !== 0 || down) return
      stopSwing()
      down = { x: ev.clientX, y: ev.clientY, lastX: ev.clientX, lastY: ev.clientY, moved: 0 }
      renderer.domElement.setPointerCapture(ev.pointerId)
    }
    const onMove = (ev: PointerEvent) => {
      if (!down) {
        // hovering pauses the idle swing so a moving tile is easy to click
        if (ev.pointerType === 'mouse') stopSwing()
        renderer.domElement.style.cursor = pick(ev)?.onClick ? 'pointer' : 'grab'
        return
      }
      const dx = ev.clientX - down.lastX
      const dy = ev.clientY - down.lastY
      down.lastX = ev.clientX
      down.lastY = ev.clientY
      down.moved = Math.max(down.moved, Math.hypot(ev.clientX - down.x, ev.clientY - down.y))
      if (down.moved < DRAG_THRESHOLD) return
      stopSwing()
      renderer.domElement.style.cursor = 'grabbing'
      const k = 2 / renderer.domElement.getBoundingClientRect().width
      const q = new THREE.Quaternion()
        .setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * k)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * k))
      globe.quaternion.premultiply(q)
      invalidate()
    }
    const onUp = (ev: PointerEvent) => {
      if (down && down.moved < DRAG_THRESHOLD) pick(ev)?.onClick?.()
      down = null
      if (renderer.domElement.hasPointerCapture(ev.pointerId)) renderer.domElement.releasePointerCapture(ev.pointerId)
      lastInteraction = performance.now()
      renderer.domElement.style.cursor = 'grab'
      invalidate()
    }
    const canvasEl = renderer.domElement
    canvasEl.addEventListener('pointerdown', onDown)
    canvasEl.addEventListener('pointermove', onMove)
    canvasEl.addEventListener('pointerup', onUp)
    const onCancel = () => { down = null; canvasEl.style.cursor = 'grab'; lastInteraction = performance.now(); invalidate() }
    canvasEl.addEventListener('pointercancel', onCancel)
    canvasEl.addEventListener('lostpointercapture', onCancel)

    // keyboard: arrows rotate, Enter opens the tile facing the viewer
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault()
        stopSwing()
        raycaster.setFromCamera(new THREE.Vector2(0, 0), cam)
        const hit = raycaster.intersectObjects([sphere, ...hexMeshes], false)[0]
        if (hit && hit.object !== sphere) tilesRef.current[hit.object.userData.index as number]?.onClick?.()
      }
      const step = 0.2
      const axis = { ArrowLeft: [0, 1, 0, -step], ArrowRight: [0, 1, 0, step], ArrowUp: [1, 0, 0, -step], ArrowDown: [1, 0, 0, step] }[ev.key]
      if (axis) {
        ev.preventDefault()
        stopSwing()
        globe.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(axis[0], axis[1], axis[2]), axis[3]))
        invalidate()
      }
    }
    canvasEl.tabIndex = 0
    canvasEl.addEventListener('keydown', onKey)

    return () => {
      disposed = true
      if (frame) cancelAnimationFrame(frame)
      canvasEl.removeEventListener('keydown', onKey)
      canvasEl.removeEventListener('pointerdown', onDown)
      canvasEl.removeEventListener('pointermove', onMove)
      canvasEl.removeEventListener('pointerup', onUp)
      canvasEl.removeEventListener('pointercancel', onCancel)
      canvasEl.removeEventListener('lostpointercapture', onCancel)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      canvasEl.remove()
    }
  }, [tileKey, size, fallback])

  if (fallback) return <Planet tiles={tiles} size={size} />

  const clickable = tiles.filter((t) => t.onClick)
  return (
    <div className="planet-3d">
      <div className="planet-3d__mount" ref={mount} role="img" aria-label={`可拖曳旋轉的星球，${tiles.length} 則投稿`} />
      {/* accessible list of tiles for keyboard / screen-reader users */}
      {clickable.length > 0 && (
        <div className="sr-only">
          {clickable.map((t) => (
            <button key={t.key} onClick={t.onClick}>開啟 {t.label} 的投稿</button>
          ))}
        </div>
      )}
    </div>
  )
}
