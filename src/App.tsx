import { useState } from 'react'
import logo from '@/imports/Cherry_Water_Logo.png'

function Nav() {
  const [open, setOpen] = useState(false)
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white shadow-md">
      <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
        <img src={logo} alt="Cherry Water Refilling Station"
          className="h-14 w-auto object-contain"
          style={{ mixBlendMode: 'multiply' }} />
        {/* Desktop links */}
        <ul className="hidden md:flex gap-8 text-sm font-semibold" style={{ fontFamily: 'Poppins, sans-serif' }}>
          <li><a href="#home" className="text-[#003566] hover:text-[#0096C7] transition-colors">Home</a></li>
          <li><a href="#about" className="text-[#003566] hover:text-[#0096C7] transition-colors">About</a></li>
          <li><a href="#services" className="text-[#003566] hover:text-[#0096C7] transition-colors">Services</a></li>
          <li><a href="#contact" className="text-[#003566] hover:text-[#0096C7] transition-colors">Contact</a></li>
        </ul>
        {/* Hamburger */}
        <button className="md:hidden p-2 text-[#003566]" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M6 18L18 6" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
          </svg>
        </button>
      </div>
      {open && (
        <div className="md:hidden bg-white border-t border-gray-100 px-6 pb-4">
          {['home', 'about', 'services', 'contact'].map(s => (
            <a key={s} href={`#${s}`} onClick={() => setOpen(false)}
              className="block py-3 text-[#003566] font-semibold capitalize border-b border-gray-100 last:border-0 hover:text-[#0096C7]">
              {s}
            </a>
          ))}
        </div>
      )}
    </nav>
  )
}

function Hero() {
  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden pt-20"
      style={{ background: 'linear-gradient(135deg, #003566 0%, #004e8c 40%, #0096C7 100%)' }}>
      {/* Decorative water bubbles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[
          { size: 220, top: '10%', left: '-5%', opacity: 0.06 },
          { size: 300, top: '60%', left: '70%', opacity: 0.05 },
          { size: 150, top: '30%', left: '80%', opacity: 0.08 },
          { size: 80, top: '75%', left: '10%', opacity: 0.1 },
        ].map((b, i) => (
          <div key={i} className="absolute rounded-full border-2 border-white"
            style={{ width: b.size, height: b.size, top: b.top, left: b.left, opacity: b.opacity }} />
        ))}
        {/* Wave at bottom */}
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0,60 C360,120 1080,0 1440,60 L1440,120 L0,120 Z" fill="white" opacity="1" />
        </svg>
      </div>

      <div className="relative max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center py-20">
        {/* Text */}
        <div className="text-white">
          <span className="inline-block bg-white/20 text-white text-xs font-semibold uppercase tracking-widest px-4 py-1.5 rounded-full mb-6">
            Pure · Fresh · Safe
          </span>
          <h1 className="text-5xl md:text-6xl font-extrabold leading-tight mb-4">
            Cherry Water<br />
            <span className="text-[#90E0EF]">Refilling Station</span>
          </h1>
          <p className="text-blue-100 text-lg leading-relaxed mb-8 max-w-md">
            Delivering clean, purified water right to your community. Affordable, safe, and always fresh — because your family deserves the best.
          </p>
          <div className="flex flex-wrap gap-4">
            <a href="#services"
              className="px-8 py-3.5 bg-white text-[#003566] font-bold rounded-full shadow-lg hover:bg-[#E8F4FD] transition-all hover:scale-105 active:scale-95">
              Our Services
            </a>
            <a href="#contact"
              className="px-8 py-3.5 border-2 border-white text-white font-bold rounded-full hover:bg-white/10 transition-all hover:scale-105 active:scale-95">
              Contact Us
            </a>
          </div>
        </div>

        {/* Logo / visual */}
        <div className="flex justify-center md:justify-end">
          <div className="relative flex items-center justify-center">
            {/* Outer glow ring */}
            <div className="absolute w-80 h-80 md:w-[26rem] md:h-[26rem] rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(144,224,239,0.25) 0%, transparent 70%)' }} />
            {/* White circular badge */}
            <div className="relative w-64 h-64 md:w-80 md:h-80 rounded-full bg-white shadow-2xl flex items-center justify-center"
              style={{ boxShadow: '0 0 60px rgba(144,224,239,0.4), 0 20px 60px rgba(0,0,0,0.2)' }}>
              <img src={logo} alt="Cherry Water Logo"
                className="w-52 md:w-68 object-contain animate-[pulse_4s_ease-in-out_infinite]"
                style={{ mixBlendMode: 'multiply' }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const services = [
  { icon: '💧', title: 'Purified Water', desc: 'Multi-stage filtered purified water — free from bacteria, heavy metals, and impurities.' },
  { icon: '🫙', title: 'Mineral Water', desc: 'Naturally enriched with essential minerals to support your body\'s daily needs.' },
  { icon: '🏠', title: 'Home Delivery', desc: 'Convenient door-to-door delivery in 5-gallon containers — schedule at your convenience.' },
  { icon: '♻️', title: 'Container Refill', desc: 'Bring your own container and refill it at low cost. Eco-friendly and economical.' },
]

function WhatWeOffer() {
  return (
    <section id="services" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-14">
          <span className="text-[#0096C7] font-semibold text-sm uppercase tracking-widest">What We Offer</span>
          <h2 className="text-4xl font-bold text-[#003566] mt-2">Everything you need</h2>
          <div className="mt-4 mx-auto w-16 h-1 rounded-full bg-[#0096C7]" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((s) => (
            <div key={s.title}
              className="group bg-white rounded-2xl p-8 shadow-md border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-center">
              <div className="text-5xl mb-4">{s.icon}</div>
              <h3 className="text-lg font-bold text-[#003566] mb-3">{s.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function TrustedPartner() {
  return (
    <section id="about" className="py-20" style={{ background: 'linear-gradient(180deg, #E8F4FD 0%, #CAF0F8 100%)' }}>
      <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-16 items-center">
        {/* Visual */}
        <div className="relative flex justify-center">
          <div className="relative w-72 h-72 md:w-96 md:h-96">
            {/* Concentric circles */}
            <div className="absolute inset-0 rounded-full border-4 border-[#0096C7]/20" />
            <div className="absolute inset-8 rounded-full border-4 border-[#0096C7]/30" />
            <div className="absolute inset-16 rounded-full bg-[#0096C7]/10 flex items-center justify-center">
              <img src={logo} alt="Cherry Water"
                className="w-40 md:w-52 object-contain"
                style={{ mixBlendMode: 'multiply' }} />
            </div>
          </div>
        </div>

        {/* Text */}
        <div>
          <span className="text-[#0096C7] font-semibold text-sm uppercase tracking-widest">About Us</span>
          <h2 className="text-4xl font-bold text-[#003566] mt-2 mb-6 leading-tight">
            Your Trusted Water Partner
          </h2>
          <p className="text-gray-600 leading-relaxed mb-5">
            At Cherry Water Refilling Station, we've been providing the community with clean, affordable, and safe drinking water for over a decade. We use state-of-the-art purification technology to ensure every drop meets the highest quality standards.
          </p>
          <p className="text-gray-600 leading-relaxed mb-8">
            We are certified by the Department of Health and undergo regular water quality testing to give you and your family peace of mind with every sip.
          </p>
          <div className="flex flex-wrap gap-4">
            {['Regular Testing', 'Community Trusted'].map(tag => (
              <span key={tag} className="flex items-center gap-2 bg-white text-[#003566] text-sm font-semibold px-4 py-2 rounded-full shadow-sm border border-[#0096C7]/30">
                <span className="w-2 h-2 rounded-full bg-[#0096C7] inline-block" />
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const standouts = [
  { icon: '🔬', title: 'Advanced Filtration', desc: 'Multi-stage reverse osmosis system removes 99.9% of contaminants.' },
  { icon: '💰', title: 'Affordable Prices', desc: 'Quality water at prices the whole community can access.' },
  { icon: '⚡', title: 'Fast & Reliable', desc: 'Quick refill service with no long waits. Open 7 days a week.' },
  { icon: '🛡️', title: 'Health Certified', desc: 'Regularly inspected and certified by local health authorities.' },
  { icon: '🚚', title: 'Doorstep Delivery', desc: 'We bring water to you — so you never have to worry about running out.' },
  { icon: '🌿', title: 'Eco-Friendly', desc: 'We encourage container reuse to reduce plastic waste in our community.' },
]

function WhyWeStandOut() {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-14">
          <span className="text-[#0096C7] font-semibold text-sm uppercase tracking-widest">Quality</span>
          <h2 className="text-4xl font-bold text-[#003566] mt-2">Why We Stand Out</h2>
          <p className="text-gray-500 mt-4 max-w-xl mx-auto">
            We go above and beyond to make sure you always have safe, clean water — without breaking the bank.
          </p>
          <div className="mt-4 mx-auto w-16 h-1 rounded-full bg-[#0096C7]" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {standouts.map((s) => (
            <div key={s.title}
              className="flex gap-4 p-6 rounded-2xl border border-gray-100 hover:shadow-lg hover:border-[#0096C7]/30 transition-all duration-300 bg-white group">
              <div className="text-3xl shrink-0 mt-0.5">{s.icon}</div>
              <div>
                <h3 className="font-bold text-[#003566] mb-1.5 group-hover:text-[#0096C7] transition-colors">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function SafetySection() {
  return (
    <section className="py-20 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #003566 0%, #0096C7 100%)' }}>
      {/* Decorative wave top */}
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-none">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="w-full h-16">
          <path d="M0,0 C360,60 1080,0 1440,40 L1440,0 Z" fill="white" />
        </svg>
      </div>

      <div className="relative max-w-6xl mx-auto px-6 pt-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Text */}
          <div className="text-white">
            <span className="inline-block bg-white/20 text-white text-xs font-semibold uppercase tracking-widest px-4 py-1.5 rounded-full mb-6">
              Safety
            </span>
            <h2 className="text-4xl font-bold mb-6 leading-tight">
              Water Tested<br />For Safety
            </h2>
            <p className="text-blue-100 leading-relaxed mb-8">
              Every batch of water we produce undergoes rigorous laboratory testing before it reaches you. We partner with accredited testing facilities to monitor microbiological, chemical, and physical parameters — so you can drink with complete confidence.
            </p>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Microbiological', val: '✓ Clean' },
                { label: 'Heavy Metals', val: '✓ Safe' },
                { label: 'pH Level', val: '7.0–7.5' },
                { label: 'TDS Level', val: '< 50 ppm' },
              ].map(item => (
                <div key={item.label} className="bg-white/10 backdrop-blur rounded-xl p-4">
                  <div className="text-xs text-blue-200 font-medium mb-1">{item.label}</div>
                  <div className="text-white font-bold">{item.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Visual card */}
          <div className="flex justify-center md:justify-end">
            <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/20 max-w-sm w-full shadow-2xl">
              <div className="text-center mb-6">
                <div className="text-6xl mb-3">🧪</div>
                <h3 className="text-white font-bold text-xl">Quality Guarantee</h3>
                <p className="text-blue-200 text-sm mt-2">Tested. Certified. Safe for the whole family.</p>
              </div>
              <div className="space-y-3">
                {['Reverse Osmosis Filtration', 'UV Sterilization', 'Ozonation Treatment', 'Monthly Lab Testing', 'DOH Compliance Audit'].map(item => (
                  <div key={item} className="flex items-center gap-3 text-white text-sm">
                    <div className="w-5 h-5 rounded-full bg-[#90E0EF] flex items-center justify-center shrink-0">
                      <svg className="w-3 h-3 text-[#003566]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Wave bottom */}
      <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="w-full h-16">
          <path d="M0,40 C360,0 1080,60 1440,0 L1440,60 L0,60 Z" fill="white" />
        </svg>
      </div>
    </section>
  )
}

// Replace YOUR_PAGE_USERNAME with your Facebook Page username or ID
const FB_MESSENGER_URL = 'https://www.facebook.com/CherryWaterRS'

function Contact() {
  return (
    <section id="contact" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-16 items-start">
        {/* Info */}
        <div>
          <span className="text-[#0096C7] font-semibold text-sm uppercase tracking-widest">Get In Touch</span>
          <h2 className="text-4xl font-bold text-[#003566] mt-2 mb-6">Contact Us</h2>
          <p className="text-gray-500 leading-relaxed mb-8">
            Have questions about our water, pricing, or delivery schedule? Message us directly on Facebook Messenger — we respond fast!
          </p>
          <div className="space-y-5">
            {[
              { icon: '📍', label: 'Address', val: '733 Martan St, Quezon City, Metro Manila' },
              { icon: '📞', label: 'Phone', val: '+63 967 038 4720' },
              { icon: '⏰', label: 'Hours', val: 'Mon–Sun: 7:00 AM – 5:30 PM' },
            ].map(item => (
              <div key={item.label} className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#E8F4FD] flex items-center justify-center text-xl shrink-0">
                  {item.icon}
                </div>
                <div>
                  <div className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-0.5">{item.label}</div>
                  <div className="text-[#003566] font-medium">{item.val}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Messenger card */}
        <div className="bg-[#E8F4FD] rounded-3xl p-8 shadow-sm flex flex-col items-center text-center">
          {/* Messenger logo */}
          <div className="w-20 h-20 rounded-full mb-5 flex items-center justify-center shadow-md"
            style={{ background: 'linear-gradient(135deg, #0099FF 0%, #A033FF 50%, #FF5C87 100%)' }}>
            <svg viewBox="0 0 48 48" className="w-10 h-10" fill="white">
              <path d="M24 4C12.95 4 4 12.47 4 23c0 5.68 2.42 10.77 6.3 14.38V44l6.37-3.5A20.8 20.8 0 0 0 24 42c11.05 0 20-8.47 20-19S35.05 4 24 4Zm2.1 25.6-5.1-5.44-9.94 5.44 10.94-11.6 5.22 5.44 9.82-5.44L26.1 29.6Z" />
            </svg>
          </div>

          <h3 className="text-2xl font-bold text-[#003566] mb-2">Message Us on Messenger</h3>
          <p className="text-gray-500 text-sm leading-relaxed mb-8 max-w-xs">
            Chat with us on Facebook Messenger to ask about orders, delivery, pricing, or anything else. We're happy to help!
          </p>

          <a href={FB_MESSENGER_URL} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl text-white font-bold text-lg shadow-lg hover:scale-105 active:scale-95 transition-all duration-200"
            style={{ background: 'linear-gradient(135deg, #0099FF 0%, #A033FF 100%)' }}>
            <svg viewBox="0 0 48 48" className="w-6 h-6" fill="white">
              <path d="M24 4C12.95 4 4 12.47 4 23c0 5.68 2.42 10.77 6.3 14.38V44l6.37-3.5A20.8 20.8 0 0 0 24 42c11.05 0 20-8.47 20-19S35.05 4 24 4Zm2.1 25.6-5.1-5.44-9.94 5.44 10.94-11.6 5.22 5.44 9.82-5.44L26.1 29.6Z" />
            </svg>
            Send Us a Message
          </a>

          <p className="text-xs text-gray-400 mt-5">
            Clicking will open Facebook Messenger
          </p>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer style={{ background: '#003566' }} className="text-white">
      <div className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8">
        <div>
          <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center mb-4 shadow-lg">
            <img src={logo} alt="Cherry Water"
              className="w-16 h-16 object-contain"
              style={{ mixBlendMode: 'multiply' }} />
          </div>
          <p className="text-blue-200 text-sm leading-relaxed">
            Clean, safe, and affordable water for your family and community — every single day.
          </p>
        </div>
        <div>
          <h4 className="font-bold text-lg mb-4">Quick Links</h4>
          <ul className="space-y-2 text-blue-200 text-sm">
            {[['Home', '#home'], ['About', '#about'], ['Services', '#services'], ['Contact', '#contact']].map(([label, href]) => (
              <li key={label}><a href={href} className="hover:text-white transition-colors">{label}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-bold text-lg mb-4">Our Products</h4>
          <ul className="space-y-2 text-blue-200 text-sm">
            {['Purified Water', 'Mineral Water', '5-Gallon Container', 'Home Delivery'].map(p => (
              <li key={p} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0096C7] inline-block" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 text-center text-blue-300 text-sm">
          © 2025 Cherry Water · All Rights Reserved.
        </div>
      </div>
    </footer>
  )
}

export default function App() {
  return (
    <>
      <Nav />
      <Hero />
      <WhatWeOffer />
      <TrustedPartner />
      <WhyWeStandOut />
      <SafetySection />
      <Contact />
      <Footer />
    </>
  )
}
