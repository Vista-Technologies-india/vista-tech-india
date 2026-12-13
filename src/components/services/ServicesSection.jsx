import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import {
  Code2,
  Search,
  TrendingUp,
  Share2,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'
import { SERVICES_SECTION_CONTENT } from '../../data/servicesData'
import './ServicesSection.css'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]
const CYCLE_INTERVAL_MS = 4200
const ORBIT_RADIUS_PCT = 41

const SERVICE_ICON_MAP = {
  Code2,
  Search,
  TrendingUp,
  Share2,
  Sparkles,
  ShieldCheck,
}

export default function ServicesSection({ services = SERVICES_SECTION_CONTENT.items }) {
  const count = Math.max(services.length, 1)
  const stepAngle = 360 / count
  const prefersReducedMotion = useReducedMotion()

  const sectionRef = useRef(null)
  const [isInView, setIsInView] = useState(false)
  const [orbitSteps, setOrbitSteps] = useState(0)
  const [resetSeed, setResetSeed] = useState(0)

  const activeIndex = ((orbitSteps % count) + count) % count
  const activeService = services[activeIndex]
  const ActiveIcon = SERVICE_ICON_MAP[activeService?.icon] || Code2

  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting)
      },
      { threshold: 0.16 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isInView || prefersReducedMotion || services.length < 2) return undefined

    const timer = window.setInterval(() => {
      setOrbitSteps((prev) => prev + 1)
    }, CYCLE_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [isInView, prefersReducedMotion, resetSeed, services.length])

  const handleSelectService = (targetIndex) => {
    setOrbitSteps((prev) => {
      const current = ((prev % count) + count) % count
      const delta = (targetIndex - current + count) % count
      return prev + delta
    })
    setResetSeed((s) => s + 1)
  }

  return (
    <section
      id="services"
      ref={sectionRef}
      className="services-section"
      aria-labelledby="services-heading"
    >
      <div className="vista-container">
        <motion.div
          className="services-header"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
        >
          <div className="services-header__left">
            <span className="vista-eyebrow">{SERVICES_SECTION_CONTENT.eyebrow}</span>
            <h2 id="services-heading" className="vista-section-title services-heading">
              Integrated Digital <span className="vista-text-orange">Services</span>
            </h2>
          </div>

          <div className="services-header__right">
            <p className="services-intro">{SERVICES_SECTION_CONTENT.intro}</p>
            {activeService && <div className="services-status-row" aria-live="off">
              <span
                className={`services-live-dot ${isInView && !prefersReducedMotion ? 'is-running' : ''}`}
              />
              <span className="services-live-label">
                {prefersReducedMotion
                  ? 'SELECT A SERVICE'
                  : isInView
                    ? `AUTO SHOWCASE · ${activeService.step} / 0${count}`
                    : 'PAUSED OUTSIDE VIEW'}
              </span>
            </div>}
          </div>
        </motion.div>

        {/* Two-Column Layout: Compact Circular Showcase (Left) + Large Service Cards (Right) */}
        {activeService ? <div className="services-two-col">
          {/* LEFT COLUMN — Compact Automatic Circular Showcase */}
          <div className="services-left-col">
            <div className="services-orbit-stage">
              <svg
                className="services-orbit-svg"
                viewBox="0 0 100 100"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={ORBIT_RADIUS_PCT}
                  stroke="#111111"
                  strokeWidth="0.5"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="31"
                  stroke="#E5E5E5"
                  strokeWidth="0.4"
                  strokeDasharray="1.5 1.5"
                />

                <g
                  className="services-orbit-rotator"
                  style={{
                    transform: `rotate(${orbitSteps * stepAngle}deg)`,
                    transformOrigin: '50px 50px',
                  }}
                >
                  <line
                    x1="50"
                    y1="27.5"
                    x2="50"
                    y2={50 - ORBIT_RADIUS_PCT}
                    stroke="#F47721"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M 38.2 10.7 A 41 41 0 0 1 61.8 10.7"
                    stroke="#F47721"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                  />
                  <circle cx="50" cy="9" r="5.8" fill="rgba(244, 119, 33, 0.16)" />
                </g>
              </svg>

              {/* Center Circle */}
              <div className="services-center-circle">
                <div className="services-center-inner">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeService.id}
                      className="services-center-content"
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -7 }}
                      transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                    >
                      <span className="services-center-step">
                        {activeService.step} / 0{count}
                      </span>

                      <div className="services-center-icon-mobile" aria-hidden="true">
                        <ActiveIcon size={18} strokeWidth={2} />
                      </div>

                      <h3 className="services-center-title">{activeService.title}</h3>
                      <p className="services-center-desc">{activeService.description}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Circular Icon Nodes */}
              {services.map((service, index) => {
                const Icon = SERVICE_ICON_MAP[service.icon] || Code2
                const angleRad = ((index * stepAngle - 90) * Math.PI) / 180
                const leftPct = 50 + ORBIT_RADIUS_PCT * Math.cos(angleRad)
                const topPct = 50 + ORBIT_RADIUS_PCT * Math.sin(angleRad)
                const isActive = index === activeIndex

                return (
                  <button
                    key={service.id}
                    type="button"
                    className={`services-orbit-node ${isActive ? 'is-active' : ''}`}
                    style={{
                      left: `${leftPct.toFixed(3)}%`,
                      top: `${topPct.toFixed(3)}%`,
                    }}
                    onClick={() => handleSelectService(index)}
                    aria-label={`${service.title}`}
                    aria-pressed={isActive}
                  >
                    <span className="services-orbit-node__icon">
                      <Icon size={19} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="services-orbit-node__label">{service.shortTitle}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* RIGHT COLUMN — Larger Alternating Orange/Black Service Cards */}
          <div className="services-cards-col" role="list" aria-label="Integrated Digital Services List">
            {services.map((service, index) => {
              const Icon = SERVICE_ICON_MAP[service.icon] || Code2
              const isOrange = index % 2 === 0
              const isActive = index === activeIndex

              return (
                <motion.button
                  key={service.id}
                  type="button"
                  role="listitem"
                  className={`service-list-card ${
                    isOrange ? 'service-list-card--orange' : 'service-list-card--black'
                  } ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleSelectService(index)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={prefersReducedMotion ? undefined : { y: -6, scale: 1.012 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    y: { type: 'spring', stiffness: 420, damping: 20 },
                    scale: { type: 'spring', stiffness: 420, damping: 22 },
                    opacity: { duration: 0.45, delay: index * 0.04, ease: EDITORIAL_EASE },
                  }}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <div className="service-list-card__icon">
                    <Icon size={22} strokeWidth={2} aria-hidden="true" />
                  </div>

                  <div className="service-list-card__content">
                    <div className="service-list-card__top">
                      <h3 className="service-list-card__title">{service.title}</h3>
                      <div className="service-list-card__badges">
                        {isActive && <span className="service-list-card__active-pill">ACTIVE</span>}
                        <span className="service-list-card__step">{service.step}</span>
                      </div>
                    </div>

                    <p className="service-list-card__desc">{service.description}</p>

                    <div className="service-list-card__tags">
                      {service.deliverables.map((tag) => (
                        <span key={tag} className="service-list-card__tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.button>
              )
            })}
          </div>
        </div> : <p className="services-intro">For current service availability, <a href="#contact">contact Vista Technologies</a>.</p>}
      </div>
    </section>
  )
}
