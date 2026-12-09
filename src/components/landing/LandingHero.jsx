import React, { useRef, useCallback, useState, useEffect } from 'react'
import { motion, useScroll, useMotionValueEvent } from 'motion/react'
import { ArrowDown, ArrowUpRight, Layers } from 'lucide-react'
import InteractiveVTLogo from './InteractiveVTLogo'
import './LandingHero.css'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]

const CAPABILITY_TAGS = [
  'Website Development',
  'Search Engine Optimization',
  'Digital Marketing',
  'Account & Page Management',
  'Creative Digital Solutions',
]

export default function LandingHero() {
  const heroRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const [hasScrolled, setHasScrolled] = useState(false)
  const pointerStateRef = useRef({
    active: false,
    clientX: 0,
    clientY: 0,
    normX: 0,
    normY: 0,
  })

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    scrollProgressRef.current = latest
  })

  useEffect(() => {
    const onScroll = () => {
      setHasScrolled(window.scrollY > 40)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const updatePointer = useCallback((clientX, clientY) => {
    const el = heroRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const normX = ((clientX - rect.left) / rect.width - 0.5) * 2
    const normY = ((clientY - rect.top) / rect.height - 0.5) * 2

    pointerStateRef.current = {
      active: true,
      clientX,
      clientY,
      normX,
      normY,
    }
  }, [])

  const handlePointerMove = useCallback(
    (e) => {
      updatePointer(e.clientX, e.clientY)
    },
    [updatePointer]
  )

  const handlePointerLeave = useCallback(() => {
    pointerStateRef.current = {
      ...pointerStateRef.current,
      active: false,
    }
  }, [])

  const handleScrollExplore = () => {
    const about = document.getElementById('about')
    if (about) {
      about.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <section
      id="home"
      ref={heroRef}
      className="hero-section"
      aria-label="Vista Technologies Hero"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      {/* Subtle architectural Swiss grid texture */}
      <div className="hero-grid-bg" aria-hidden="true" />

      <div className="vista-container hero-inner">
        <div className="hero-split">
          {/* Left Editorial Typography & Business Value Proposition */}
          <div className="hero-copy-col">
            <motion.div
              className="hero-eyebrow-wrap"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25, ease: EDITORIAL_EASE }}
            >
              <span className="vista-eyebrow">DIGITAL SOLUTIONS STUDIO</span>
            </motion.div>

            <motion.h1
              className="hero-headline"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.68, delay: 0.34, ease: EDITORIAL_EASE }}
            >
              Building <span className="vista-text-orange">Digital Experiences</span> That Move Businesses <span className="vista-text-orange">Forward.</span>
            </motion.h1>

            <motion.p
              className="hero-supporting"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.44, ease: EDITORIAL_EASE }}
            >
              We turn ideas into meaningful digital solutions that help businesses grow.
            </motion.p>

            <motion.div
              className="hero-actions"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.52, ease: EDITORIAL_EASE }}
            >
              <a href="#services" className="vista-btn vista-btn--orange">
                <Layers size={16} aria-hidden="true" />
                <span>Explore Services</span>
              </a>
              <a href="#contact" className="vista-btn vista-btn--outline">
                <span>Start a Project</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </motion.div>

            <motion.ul
              className="hero-capabilities"
              aria-label="Core Digital Disciplines"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.62 }}
            >
              {CAPABILITY_TAGS.map((tag) => (
                <li key={tag} className="hero-capability-pill">
                  <span className="hero-capability-dot" aria-hidden="true" />
                  <span>{tag}</span>
                </li>
              ))}
            </motion.ul>
          </div>

          {/* Right: Clean Transparent Original VT Mark (No Box, No Overlays) */}
          <motion.div
            className="hero-reveal-col"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.08, ease: EDITORIAL_EASE }}
          >
            <InteractiveVTLogo
              pointerStateRef={pointerStateRef}
              scrollProgressRef={scrollProgressRef}
              tone="light"
            />
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <div className={`hero-scroll-row ${hasScrolled ? 'is-dimmed' : ''}`}>
          <button
            type="button"
            className="hero-scroll-btn"
            onClick={handleScrollExplore}
            aria-label="Scroll to explore About Vista Technologies"
          >
            <span className="hero-scroll-text">SCROLL TO EXPLORE</span>
            <motion.span
              className="hero-scroll-arrow"
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden="true"
            >
              <ArrowDown size={15} />
            </motion.span>
          </button>
        </div>
      </div>
    </section>
  )
}
