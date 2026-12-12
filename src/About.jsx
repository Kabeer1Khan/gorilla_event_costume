import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// The 3 lines. Change the text or the look of each line here.
const LINES = [
  { t: 'We bring the gorilla.', cls: 'text-white' },
  { t: 'You bring the crowd.', cls: 'text-transparent md:ml-[6vw]', style: { WebkitTextStroke: '.014em #fff' } },
  { t: 'Nobody forgets it.', cls: 'bg-gradient-to-r from-white via-zinc-300 to-zinc-600 bg-clip-text text-transparent' },
]
// Placeholder numbers: replace with the client's real ones.
const STATS = [
  { n: 98, label: 'Happy clients' },
  { n: 100, label: 'On-time delivery' },
  { n: 94, label: 'Trusted by repeat hosts' },
]

export default function About() {
  const wrap = useRef(), panel = useRef()

  useEffect(() => {
    const nums = gsap.utils.toArray('.ab-n', wrap.current)
    const show = p => nums.forEach((el, i) => { el.textContent = Math.round(STATS[i].n * p) })
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { show(1); return }
    const k = { p: 0 }
    const ctx = gsap.context(() => {
      show(0)
      gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: { trigger: wrap.current, start: 'top 70%', end: 'bottom bottom', scrub: .6 }
      })
        .from('.ab-l', { yPercent: 115, rotate: 4, stagger: .06, duration: .16 }, .02)
        .from('.ab-line', { scaleX: 0, duration: .2 }, .14)
        .from('.ab-s', { y: 40, opacity: 0, stagger: .04, duration: .14 }, .16)
        .to(k, { p: 1, duration: .3, ease: 'none', onUpdate: () => show(k.p) }, .18)
        .set({}, {}, 1) // keeps the timeline 1 long so the content stays put while pinned
    }, wrap)
    return () => ctx.revert()
  }, [])

  // soft spotlight that follows the cursor
  const glow = e => {
    const r = panel.current.getBoundingClientRect()
    panel.current.style.setProperty('--x', e.clientX - r.left + 'px')
    panel.current.style.setProperty('--y', e.clientY - r.top + 'px')
  }

  return (
    <section id="about" ref={wrap} className="relative h-[300vh] bg-ink">
      <div
        ref={panel}
        onPointerMove={glow}
        className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden bg-ink px-6 text-white md:px-16"
        style={{ backgroundImage: 'radial-gradient(520px circle at var(--x,50%) var(--y,40%), rgba(255,255,255,.09), transparent 60%)' }}
      >
        <h2 className="font-display leading-[1.05]" style={{ fontSize: 'clamp(1.5rem,6vw,6.5rem)' }}>
          {LINES.map(l => (
            <span key={l.t} className="block overflow-hidden py-[.06em]">
              <span className={`ab-l inline-block ${l.cls}`} style={l.style}>{l.t}</span>
            </span>
          ))}
        </h2>

        <div className="mt-12 md:mt-20">
          <div className="ab-line h-px origin-left bg-white/25" />
          <ul className="grid grid-cols-3 gap-3 pt-6 md:gap-10 md:pt-10">
            {STATS.map(s => (
              <li key={s.label} className="ab-s">
                <p className="font-display leading-none tabular-nums" style={{ fontSize: 'clamp(1.8rem,6vw,5.5rem)' }}>
                  <span className="ab-n">0</span>%
                </p>
                <p className="mt-2 text-xs text-white/60 md:text-base">{s.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}