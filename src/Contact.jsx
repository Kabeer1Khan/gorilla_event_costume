import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Client ka WhatsApp number yahan likhein, country code ke saath (example: '923001234567')
const WHATSAPP = ''
const PLANS = [
  { id: '30 minutes', price: 'PKR 15,000', note: 'Quick surprise' },
  { id: '1 hour', price: 'PKR 25,000', note: 'Full party' },
]
const field = 'w-full border-b border-ink/20 bg-transparent py-3 text-base outline-none transition-colors placeholder:text-ink/40 focus:border-ink'

export default function Contact() {
  const wrap = useRef()
  const [plan, setPlan] = useState(PLANS[1].id)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      const from = (targets, trigger, vars) => gsap.from(targets, { ...vars, ease: 'power3.out', scrollTrigger: { trigger, start: 'top 80%' } })
      from('.ct-l', '.ct-head', { yPercent: 115, rotate: 4, duration: 1, stagger: .1 })
      from('.ct-f', '.ct-form', { y: 40, opacity: 0, duration: .8, stagger: .08 })
      from('.ft-c', '.ft-word', { yPercent: 100, duration: 1, stagger: .05 })
    }, wrap)
    return () => ctx.revert()
  }, [])

  const send = e => {
    e.preventDefault()
    const d = new FormData(e.target)
    const text = `Gorilla booking\nName: ${d.get('name')}\nPhone: ${d.get('phone')}\nDate: ${d.get('date')}\nCity: ${d.get('city')}\nDuration: ${plan}\n${d.get('note')}`
    if (!WHATSAPP) return setMsg('Demo only: add the WhatsApp number to start receiving bookings.')
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    setMsg('WhatsApp is opening with your booking details.')
  }

  return (
    <div ref={wrap}>
      <section id="contact" className="bg-white px-6 py-24 text-ink md:px-16 md:py-32">
        <div className="mx-auto grid max-w-6xl gap-14 md:grid-cols-2 md:gap-20">
          <div className="ct-head">
            <h2 className="font-display leading-[1.05]" style={{ fontSize: 'clamp(2.4rem,6vw,5.5rem)' }}>
              {['Book the', 'gorilla.'].map(t => (
                <span key={t} className="block overflow-hidden py-[.06em]"><span className="ct-l inline-block">{t}</span></span>
              ))}
            </h2>
            <p className="mt-6 max-w-sm text-ink/60">Tell us when and where. We will confirm your slot on WhatsApp.</p>
          </div>

          <form onSubmit={send} className="ct-form space-y-6">
            <div className="ct-f grid grid-cols-2 gap-3">
              {PLANS.map(p => (
                <button type="button" key={p.id} onClick={() => setPlan(p.id)} aria-pressed={plan === p.id}
                  className={`rounded-2xl p-4 text-left ring-1 transition duration-300 hover:-translate-y-1 md:p-5 ${plan === p.id ? 'bg-ink text-white ring-ink' : 'ring-ink/15'}`}>
                  <span className="block text-sm opacity-60">{p.id}</span>
                  <span className="mt-1 block font-display text-xl md:text-2xl">{p.price}</span>
                  <span className="mt-1 block text-xs opacity-60">{p.note}</span>
                </button>
              ))}
            </div>
            <div className="ct-f grid gap-4 sm:grid-cols-2">
              <input className={field} name="name" placeholder="Your name" aria-label="Your name" required />
              <input className={field} name="phone" type="tel" placeholder="Phone number" aria-label="Phone number" required />
              <input className={field} name="date" type="date" aria-label="Event date" required />
              <input className={field} name="city" placeholder="City" aria-label="City" required />
            </div>
            <textarea className={`ct-f resize-none ${field}`} name="note" rows="3" placeholder="Anything we should know?" aria-label="Message" />
            <div className="ct-f">
              <button className="w-full rounded-full bg-ink py-4 font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-xl">Send on WhatsApp</button>
              <p role="status" className="mt-3 min-h-5 text-sm text-ink/60">{msg}</p>
            </div>
          </form>
        </div>
      </section>

      <footer className="overflow-hidden bg-ink px-6 pt-16 text-white md:px-16">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 border-b border-white/15 pb-10 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xs text-white/60">A full-size gorilla for birthdays, mehndis, dinners and pranks.</p>
          <ul className="flex flex-wrap gap-6 text-sm">
            {['Home', 'About', 'Gallery', 'Contact'].map(l => (
              <li key={l}><a href={`#${l.toLowerCase()}`} className="text-white/70 transition hover:text-white">{l}</a></li>
            ))}
          </ul>
        </div>
        <p aria-label="Go Bananas" className="ft-word flex select-none justify-center overflow-hidden whitespace-nowrap py-6 font-display leading-none" style={{ fontSize: '10.5vw' }}>
          {[...'GO BANANAS'].map((c, i) => <span key={i} aria-hidden="true" className="ft-c inline-block">{c === ' ' ? ' ' : c}</span>)}
        </p>
        <div className="flex flex-col gap-2 pb-6 text-xs text-white/40 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Go Bananas. Demo website.</p>
          <p>3D model: “Gorilla” by jimmyho905 on Sketchfab, CC Attribution.</p>
        </div>
      </footer>
    </div>
  )
}