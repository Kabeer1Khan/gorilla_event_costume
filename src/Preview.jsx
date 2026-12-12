import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Put a photo in public/ and write its path in img (example: '/bhangra.jpg')
const DANCES = [
  { name: 'Bhangra', sec: 8, img: '' },
  { name: 'Chest Beat', sec: 6, img: '' },
  { name: 'Disco', sec: 7, img: '' },
]

const { sin, cos, abs, max, PI } = Math
// Each dance returns bone rotations [x, y, z] in world space. L = left, R = right.
// Arms: +z raises the left arm, -z raises the right arm. -x swings forward.
const MOVES = [
  t => { // Bhangra: both arms up, shoulders bouncing, knees kicking
    const b = abs(sin(t * 6)), s = sin(t * 6), l = max(0, s), r = max(0, -s)
    return {
      armL: [0, 0, 1.55 + b * .25], foreL: [0, 0, .9 - b * .35], armR: [0, 0, -1.55 - b * .25], foreR: [0, 0, -.9 + b * .35],
      spine: [0, sin(t * 3) * .18, s * .1], head: [0, 0, -s * .15],
      thighL: [-l * .8, 0, 0], shinL: [l * 1.3, 0, 0], thighR: [-r * .8, 0, 0], shinR: [r * 1.3, 0, 0],
      y: b * .12, turn: sin(t * 1.5) * .35,
    }
  },
  t => { // Chest beat: fists hit the chest one by one, then a roar
    const roar = max(0, sin(t * 1.6 - 1.2)) ** 3, a = max(0, sin(t * 11)), c = max(0, -sin(t * 11)), k = 1 - roar, sq = .35 + roar * .15
    return {
      armL: [-.75 * k + -.2 * roar, -.5 * k, roar * 1.1], foreL: [-.4 * k, -(1.3 + a * .5) * k, roar * .5],
      armR: [-.75 * k + -.2 * roar, .5 * k, -roar * 1.1], foreR: [-.4 * k, (1.3 + c * .5) * k, -roar * .5],
      spine: [.08 - roar * .3, (a - c) * .08, 0], head: [-roar * .5, 0, 0], jaw: [roar * .5, 0, 0],
      thighL: [-sq, 0, .1], shinL: [sq * 2, 0, 0], thighR: [-sq, 0, -.1], shinR: [sq * 2, 0, 0],
      y: -sq * sq * .45, turn: 0, puff: .05 + a * .04,
    }
  },
  (t, p) => { // Disco: point up and across, hip swing, one full spin at the end
    const s = sin(t * 4), up = (s + 1) / 2, spin = gsap.parseEase('power2.inOut')(gsap.utils.clamp(0, 1, (p - .68) / .22))
    return {
      armR: [-.3, 0, -.2 - up * 2], foreR: [0, 0, -.2 * up], armL: [0, 0, .3], foreL: [-.6, -.9, 0],
      spine: [0, s * .3, -s * .15], head: [0, -s * .25, s * .1], hips: [0, 0, s * .12],
      thighL: [0, 0, -s * .12], thighR: [0, 0, -s * .12],
      y: abs(cos(t * 4)) * .07, turn: s * .2 + spin * PI * 2,
    }
  },
]

const BONES = {
  hips: /root[ _]hips/, spine: /spine[ _]upper/, head: /head[ _]neck[ _]upper/, jaw: /head[ _]jaw/,
  armL: /arm[ _]left[ _]shoulder[ _]2/, foreL: /arm[ _]left[ _]elbow/, armR: /arm[ _]right[ _]shoulder[ _]2/, foreR: /arm[ _]right[ _]elbow/,
  thighL: /leg[ _]left[ _]thigh/, shinL: /leg[ _]left[ _]knee/, thighR: /leg[ _]right[ _]thigh/, shinR: /leg[ _]right[ _]knee/,
}

export default function Preview() {
  const wrap = useRef(), cv = useRef(), play = useRef(null)
  const [active, setActive] = useState(-1)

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
    const rig = {}, q = new THREE.Quaternion(), e = new THREE.Euler()
    let raf, cur = null, seen = false

    new GLTFLoader().load(__MODEL__, g => {
      const m = g.scene
      m.updateWorldMatrix(true, true)
      let bot = 1e9; const pt = new THREE.Vector3()
      m.traverse(o => {
        if (o.isMesh) { o.frustumCulled = false; [].concat(o.material).forEach(x => { x.envMapIntensity = .5; if (x.metalness > .2) x.metalness = .2 }) }
        if (!o.isBone) return
        bot = Math.min(bot, o.getWorldPosition(pt).y)
        for (const k in BONES) if (!rig[k] && BONES[k].test(o.name)) {
          const parent = o.parent.getWorldQuaternion(new THREE.Quaternion())
          rig[k] = { bone: o, rest: o.quaternion.clone(), parent, inv: parent.clone().invert() }
        }
      })
      const sc = 2.5 / 2.21
      m.scale.multiplyScalar(sc); m.position.y = -(bot - .02) * sc
      pivot.add(m)
    })

    play.current = i => { cur = i < 0 ? null : { i, t0: performance.now() } }

    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight, a = w / h
      r.setSize(w, h, false); cam.aspect = a; cam.updateProjectionMatrix()
      const z = max(8.6, 6.2 / a)
      cam.position.set(0, a < .9 ? 1.2 : 1.42, z)
    }
    fit(); addEventListener('resize', fit)

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!seen) return
      const now = performance.now() / 1000
      let pose = {}, w = 0
      if (cur) {
        const d = DANCES[cur.i].sec, t = now - cur.t0 / 1000
        if (t >= d) { cur = null; setActive(-1) }
        else { pose = MOVES[cur.i](t, t / d); w = gsap.utils.clamp(0, 1, Math.min(t / .5, (d - t) / .6)) }
      }
      for (const k in rig) {
        const b = rig[k], a = pose[k] || [0, 0, 0]
        // turn a world-space rotation into this bone's local space (works whatever the bone axes are)
        q.setFromEuler(e.set(a[0] * w, a[1] * w, a[2] * w))
        q.premultiply(b.inv).multiply(b.parent)
        b.bone.quaternion.slerp(q.multiply(b.rest), .35)
      }
      pivot.position.y = (pose.y || 0) * w
      // a finished full spin equals zero, so it is not faded back
      const turn = pose.turn || 0
      pivot.rotation.y = turn > PI ? turn : turn * w
      if (rig.spine) rig.spine.bone.scale.setScalar(1 + sin(now * 1.7) * .012 + (pose.puff || 0) * w)
      r.render(scene, cam)
    }
    loop()

    const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (!seen) { cur = null; setActive(-1) } })
    io.observe(wrap.current)
    const ctx = gsap.context(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.timeline({ scrollTrigger: { trigger: wrap.current, start: 'top 75%', end: 'top 10%', scrub: .6 } })
        .from(el, { opacity: 0, y: 120 }, 0)
        .from('.pv-t', { opacity: 0, x: -50, stagger: .1 }, .1)
        .from('.pv-c', { opacity: 0, x: 60, stagger: .1 }, .1)
    }, wrap)

    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); io.disconnect(); ctx.revert(); r.dispose() }
  }, [])

  const dance = i => { setActive(i); play.current(i) }

  return (
    <section id="gallery" ref={wrap} className="relative h-screen min-h-[600px] overflow-hidden bg-white text-ink">
      <canvas ref={cv} aria-label="Dancing gorilla" className="absolute inset-0 h-full w-full" />

      <div className="pointer-events-none absolute left-5 top-24 md:left-16 md:top-1/2 md:-translate-y-1/2">
        <h2 className="pv-t font-display leading-[1.05]" style={{ fontSize: 'clamp(1.8rem,3.6vw,4.5rem)' }}>Pick a move.<br />He does the rest.</h2>
        <p className="pv-t mt-3 max-w-[16rem] text-sm text-ink/60 md:text-base">Tap a card and watch the gorilla dance.</p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex gap-3 p-4 md:inset-x-auto md:right-10 md:top-1/2 md:w-56 md:-translate-y-1/2 md:flex-col md:p-0">
        {DANCES.map((d, i) => (
          <div key={d.name} className="pv-c flex-1">
            <button onClick={() => dance(i)} aria-pressed={active === i}
              className={`group relative block h-24 w-full overflow-hidden rounded-2xl text-left ring-ink transition duration-300 hover:-translate-y-1 hover:shadow-xl md:h-[20vh] ${active === i ? 'ring-4' : 'ring-1 ring-ink/10'}`}>
              {d.img
                ? <img src={d.img} alt="" className="h-full w-full object-cover grayscale transition duration-500 group-hover:scale-110" />
                : <span className="block h-full w-full bg-gradient-to-br from-zinc-200 to-zinc-500 transition duration-500 group-hover:scale-110" />}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-sm font-semibold text-white">{d.name}</span>
              {active === i && <span className="absolute left-0 top-0 h-1.5 bg-ink" style={{ animation: `pv-bar ${d.sec}s linear forwards` }} />}
            </button>
          </div>
        ))}
      </div>
      <style>{'@keyframes pv-bar{from{width:0}to{width:100%}}'}</style>
    </section>
  )
}