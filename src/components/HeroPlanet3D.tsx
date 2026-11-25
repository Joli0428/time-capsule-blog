import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import heroPlanet from '../assets/figma/planet-hero.svg'
import { cssTimeMs } from '../lib/motion'

/** A real globe rotating around its vertical axis; the ring keeps its orbital plane. */
export default function HeroPlanet3D() {
  const host = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFallback(true)
      return
    }
    const css = getComputedStyle(document.documentElement)
    const color = (name: string) => css.getPropertyValue(name).trim()
    const seconds = cssTimeMs('--motion-planet-spin-duration', 36000) / 1000
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1.7, 1.7, 1.7, -1.7, .1, 20)
    camera.position.z = 6
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.setAttribute('aria-hidden', 'true')
    el.appendChild(renderer.domElement)
    const resources: { dispose: () => void }[] = []
    const material = (token: string, options: THREE.MeshBasicMaterialParameters = {}) => {
      const m = new THREE.MeshBasicMaterial({ color: color(token), ...options })
      resources.push(m)
      return m
    }
    const sphere = (radius: number, token: string) => {
      const geometry = new THREE.SphereGeometry(radius, 64, 48)
      resources.push(geometry)
      return new THREE.Mesh(geometry, material(token))
    }
    const outline = (radius: number) => {
      const geometry = new THREE.SphereGeometry(radius, 64, 48)
      resources.push(geometry)
      return new THREE.Mesh(geometry, material('--planet-outline', { side: THREE.BackSide }))
    }
    const shadowGeometry = new THREE.CircleGeometry(1.005, 64)
    resources.push(shadowGeometry)
    const shadow = new THREE.Mesh(shadowGeometry, material('--planet-shadow'))
    shadow.position.set(0, -.045, -3)
    scene.add(shadow, outline(1.009))

    const globe = new THREE.Group()
    scene.add(globe)
    globe.add(sphere(1, '--action-primary'))

    // Surface details use depth testing, so they disappear behind the globe.
    for (const [longitude, latitude, radius] of [[-.5, .5, .09], [.55, .05, .12], [-.35, -.65, .05], [2.1, .3, .1], [-2, -.3, .08]]) {
      const direction = new THREE.Vector3(Math.sin(longitude) * Math.cos(latitude), Math.sin(latitude), Math.cos(longitude) * Math.cos(latitude))
      const geometry = new THREE.CircleGeometry(radius, 40)
      resources.push(geometry)
      const crater = new THREE.Mesh(geometry, material('--planet-crater'))
      crater.position.copy(direction.clone().multiplyScalar(1.003))
      crater.lookAt(direction.clone().multiplyScalar(2))
      globe.add(crater)
    }

    // An envelope decal is projected onto the sphere rather than flipping a flat image.
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 384
    const ctx = canvas.getContext('2d')!
    ctx.lineWidth = 8
    ctx.strokeStyle = color('--planet-outline')
    ctx.fillStyle = color('--planet-shadow')
    ctx.beginPath(); ctx.roundRect(30, 36, 452, 318, 35); ctx.fill()
    ctx.fillStyle = color('--surface')
    ctx.beginPath(); ctx.roundRect(24, 20, 452, 318, 35); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(54, 65); ctx.lineTo(235, 205); ctx.quadraticCurveTo(250, 218, 266, 205); ctx.lineTo(446, 65); ctx.stroke()
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    resources.push(texture)
    const envelopeGeometry = new THREE.PlaneGeometry(.79, .59, 24, 18)
    const positions = envelopeGeometry.getAttribute('position')
    const lean = .16
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i)
      const rx = x * Math.cos(lean) - y * Math.sin(lean)
      const ry = x * Math.sin(lean) + y * Math.cos(lean)
      positions.setXYZ(i, rx, ry, Math.sqrt(1 - rx * rx - ry * ry) * 1.012)
    }
    envelopeGeometry.computeBoundingSphere()
    resources.push(envelopeGeometry)
    globe.add(new THREE.Mesh(envelopeGeometry, material('--surface', { map: texture, transparent: true, alphaTest: .05 })))

    // The ring is geometry with real front/back occlusion, not part of a spinning card.
    const orbit = new THREE.Group()
    orbit.rotation.z = .35
    const ringPlane = new THREE.Group()
    ringPlane.rotation.x = -1.22
    orbit.add(ringPlane)
    scene.add(orbit)
    const ring = (inner: number, outer: number, token: string) => {
      const geometry = new THREE.RingGeometry(inner, outer, 160)
      resources.push(geometry)
      const mesh = new THREE.Mesh(geometry, material(token, { side: THREE.DoubleSide }))
      ringPlane.add(mesh)
      return mesh
    }
    ring(1.16, 1.44, '--planet-shadow')
    ring(1.18, 1.42, '--tile-lilac').position.z = .004
    ring(1.23, 1.28, '--surface').position.z = .008
    ring(1.36, 1.38, '--planet-outline').position.z = .012

    for (const [x, y, radius, token] of [[-1.18, .88, .13, '--surface'], [1.22, -.95, .11, '--tile-blush']] as const) {
      const moon = sphere(radius, token)
      moon.position.set(x, y, 0)
      const moonOutline = outline(radius + .007)
      moonOutline.position.copy(moon.position)
      const moonShadow = sphere(radius, '--planet-shadow')
      moonShadow.position.set(x, y - .035, -.05)
      scene.add(moonShadow, moonOutline, moon)
    }

    let frame = 0
    let visible = true
    let angle = 0
    let previous = 0
    let disposed = false
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const draw = (now: number) => {
      frame = 0
      if (disposed) return
      if (previous && !reducedMotion.matches) angle += Math.min((now - previous) / 1000, .05) * Math.PI * 2 / seconds
      previous = now
      globe.rotation.y = angle
      renderer.render(scene, camera)
      if (visible && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(draw)
    }
    const resume = () => {
      if (frame) cancelAnimationFrame(frame)
      previous = 0
      frame = requestAnimationFrame(draw)
    }
    const resize = new ResizeObserver(() => {
      const size = el.clientWidth
      if (size) { renderer.setSize(size, size); resume() }
    })
    resize.observe(el)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) resume()
      else { cancelAnimationFrame(frame); frame = 0; previous = 0 }
    })
    observer.observe(el)
    const visibility = () => { if (!document.hidden) resume(); else { cancelAnimationFrame(frame); frame = 0; previous = 0 } }
    document.addEventListener('visibilitychange', visibility)
    reducedMotion.addEventListener('change', resume)
    const lost = (event: Event) => { event.preventDefault(); setFallback(true) }
    renderer.domElement.addEventListener('webglcontextlost', lost)
    resume()
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      reducedMotion.removeEventListener('change', resume)
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      resources.forEach((resource) => resource.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [fallback])

  return fallback ? <img src={heroPlanet} alt="拾光星群的星球插畫" />
    : <div ref={host} className="hero-planet-3d" role="img" aria-label="沿垂直軸自轉的拾光星群星球" />
}
