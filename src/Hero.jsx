import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import About from './About.jsx'
import Preview from './Preview.jsx'
import Contact from './Contact.jsx'

gsap.registerPlugin(ScrollTrigger)

const BRAND = 'GO BANANAS'
const LINKS = ['Home', 'About', 'Gallery', 'Contact']
// shared motion state: p = smoothed scroll progress, enter = gorilla entrance, puff/hop = click reaction
const S = { p: 0, tp: 0, mx: 0, enter: 0, puff: 0, hop: 0, busy: 0 }

function Nav() {
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const f = () => setSolid(window.scrollY > 40)
    f(); addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])
  return (
    <header data-in="nav" className="fixed inset-x-0 top-0 z-50 flex justify-center px-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
      <nav className={`flex w-full max-w-5xl items-center justify-between rounded-full px-4 py-2.5 transition-all duration-500 md:px-5 ${solid ? 'bg-white/85 shadow-[0_8px_30px_rgba(0,0,0,.08)] backdrop-blur-md' : 'bg-white/60 ring-1 ring-ink/10 backdrop-blur-sm'}`}>
        <a href="#home" className="font-display text-lg tracking-tight text-ink">Go Bananas</a>
        <ul className="hidden gap-8 text-sm font-medium md:flex">
          {LINKS.map(l => <li key={l}><a href={`#${l.toLowerCase()}`} className="link-u">{l}</a></li>)}
        </ul>
        <a href="#contact" className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5">Book now</a>
      </nav>
    </header>
  )
}

export default function Hero() {
  const track = useRef(), stage = useRef(), cv = useRef()

  // smooth scroll + page-load sequence + scroll-scrubbed timeline + mouse parallax
  useEffect(() => {
    const lenis = new Lenis()
    lenis.on('scroll', ScrollTrigger.update)
    const tick = t => lenis.raf(t * 1000)
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
    let move
    const ctx = gsap.context(() => {
      gsap.set('.copy-i,.hint', { opacity: 0, y: 30 })
      gsap.timeline({ defaults: { ease: 'power4.out' } })
        .from('.ch', { yPercent: 115, rotate: 8, duration: 1.2, stagger: .06 }, .1)
        .from('.shade-i', { opacity: 0, scale: .5, duration: 1.4 }, .6)
        .from('[data-in=nav]', { yPercent: -150, opacity: 0, duration: 1 }, 1)

      gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: { trigger: track.current, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { S.tp = s.progress } }
      })
        .to('.brand', { scale: 1.5, yPercent: -35 }, 0)
        .to('.copy', { y: -90, opacity: 0, duration: .4 }, 0)
        .to('.shade', { opacity: 0, duration: .35 }, 0)
        .to(stage.current, { opacity: 0, duration: .28 }, .72)

      const bx = gsap.quickTo('.brand', 'x', { duration: .9, ease: 'power3' })
      move = e => { S.mx = e.clientX / innerWidth * 2 - 1; bx(S.mx * -28) }
      addEventListener('pointermove', move)
    }, track)
    return () => { removeEventListener('pointermove', move); ctx.revert(); gsap.ticker.remove(tick); lenis.destroy() }
  }, [])

  // three.js gorilla
  useEffect(() => {
    const el = cv.current
    const r = new THREE.WebGLRenderer({ canvas: el, alpha: true, antialias: true })
    r.setPixelRatio(Math.min(devicePixelRatio, 2))
    r.toneMapping = THREE.ACESFilmicToneMapping
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 100)
    scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcfcfcf, .9))
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 5, 4); scene.add(key)
    const rim = new THREE.DirectionalLight(0xffffff, 1.3); rim.position.set(4, 3, -3); scene.add(rim)
    const pivot = new THREE.Group(); scene.add(pivot)
    let spine, raf
    const reveal = () => gsap.to('.copy-i,.hint', { opacity: 1, y: 0, stagger: .12, duration: 1, delay: .5, ease: 'power3.out' })

    new GLTFLoader().load(__MODEL__, g => {
      const m = g.scene
      // bones are the reliable reference (mesh bounds come out rotated 90deg); model is ~2.21 tall natively
      m.updateWorldMatrix(true, true)
      let bot = 1e9; const pt = new THREE.Vector3()
      m.traverse(o => { if (o.isBone) { o.getWorldPosition(pt); bot = Math.min(bot, pt.y) } })
      const sc = 2.5 / 2.21
      m.scale.multiplyScalar(sc)
      m.position.set(0, -(bot - .02) * sc, 0)
      m.traverse(o => {
        if (/spine[ _]upper/.test(o.name)) spine = o
        if (o.isMesh) {
          o.frustumCulled = false
          ;[].concat(o.material).forEach(x => { x.envMapIntensity = .5; if (x.metalness > .2) x.metalness = .2 })
        }
      })
      pivot.add(m)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) S.enter = 1
      else gsap.to(S, { enter: 1, duration: 1.9, ease: 'back.out(1.3)' })
      reveal()
    }, undefined, err => { console.error(err); reveal() })

    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight, a = w / h
      r.setSize(w, h, false); cam.aspect = a
      const z = Math.max(7, 5.4 / a), vh = 2 * z * Math.tan(cam.fov * Math.PI / 360), lift = a < .9 ? .27 : .09
      cam.position.set(0, (.5 - lift) * vh, z); cam.updateProjectionMatrix()
    }
    fit(); addEventListener('resize', fit)

    const ray = new THREE.Raycaster(), v = new THREE.Vector2()
    const click = e => {
      const b = el.getBoundingClientRect()
      v.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(v, cam)
      if (S.busy || !ray.intersectObject(pivot, true).length) return
      S.busy = 1
      gsap.to('.hint', { opacity: 0, y: -10, duration: .4 })
      gsap.timeline({ onComplete: () => { S.busy = 0 } })
        .to(S, { hop: .35, duration: .22, ease: 'power2.out' })
        .to(S, { hop: 0, duration: .45, ease: 'bounce.out' })
        .to(S, { puff: .07, duration: .12, repeat: 5, yoyo: true, ease: 'sine.inOut' }, .15)
    }
    el.addEventListener('click', click)

    const clock = new THREE.Clock()
    const loop = () => {
      raf = requestAnimationFrame(loop)
      S.p += (S.tp - S.p) * .08
      if (S.p > .995) return
      const t = clock.getElapsedTime(), e = S.enter, p = S.p
      pivot.visible = e > 0
      pivot.position.y = -(1 - e) * 3.2 - p * 1.4 + S.hop
      pivot.scale.setScalar((.8 + .2 * e) * (1 + p * .35))
      pivot.rotation.y += (S.mx * .4 + p * 1.1 - pivot.rotation.y) * .06
      pivot.rotation.z = Math.sin(t * .9) * .012
      if (spine) spine.scale.setScalar(1 + Math.sin(t * 1.7) * .012 + S.puff)
      r.render(scene, cam)
    }
    loop()
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); el.removeEventListener('click', click); r.dispose() }
  }, [])

  return (
    <>
      <main id="home" ref={track} className="relative h-[260vh]">
        <Nav />
        <section ref={stage} className="sticky top-0 h-screen overflow-hidden bg-white">
          <h1 aria-label="Go Bananas" className="brand absolute inset-x-0 top-[15%] flex select-none justify-center font-display leading-none text-white" style={{ fontSize: 'clamp(3.2rem,12.6vw,15rem)', WebkitTextStroke: '.014em #0A0A0A' }}>
            {[...BRAND].map((c, i) => (
              <span key={i} aria-hidden="true" className="inline-block overflow-hidden px-[.02em] pb-[.12em] pt-[.06em]">
                <span className="ch inline-block" style={{ textShadow: '.035em .045em 0 #0A0A0A' }}>{c === ' ' ? '\u00A0' : c}</span>
              </span>
            ))}
          </h1>

          <div className="shade absolute inset-x-0 bottom-[7%] flex justify-center max-md:bottom-[25%]">
            <div className="shade-i h-[3vmin] w-[30vmin] rounded-full bg-black/20 blur-xl" />
          </div>

          <canvas ref={cv} aria-label="3D gorilla, click it" className="absolute inset-0 z-10 h-full w-full" />

          <div className="hint pointer-events-none absolute right-5 top-[56%] z-20 flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-medium ring-1 ring-ink/10 backdrop-blur md:right-[20%]">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink/50" /><span className="relative h-2.5 w-2.5 rounded-full bg-ink" /></span>
            Click the gorilla
          </div>

          <div className="copy absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-6 p-5 md:p-10">
            <div className="copy-i max-md:mx-auto max-md:text-center md:max-w-xs">
              <p className="text-lg font-semibold leading-snug md:text-xl">A full-size gorilla walks into your event.</p>
              <p className="mt-2 hidden text-sm text-ink/60 md:block">Birthdays, mehndis, corporate dinners and pranks. Book 30 or 60 minutes of pure chaos.</p>
              <a href="#contact" className="mt-4 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5">Check availability</a>
            </div>
            <div className="hidden flex-col items-center gap-2 text-xs font-medium text-ink/60 md:flex">
              Scroll<span className="cue h-10 w-px bg-ink/40" />
            </div>
          </div>
        </section>
      </main>
      <About />
      <Preview />
      <Contact />
    </>
  )
}