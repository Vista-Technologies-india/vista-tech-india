import React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Code2, Search, TrendingUp, Share2, Layers } from 'lucide-react'
import { ABOUT_CONTENT } from '../../data/aboutData'
import './AboutSection.css'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]
const BOUNCE_EASE = [0.22, 1, 0.36, 1]

const ICON_MAP = {
  Code2,
  Search,
  TrendingUp,
  Share2,
  Layers,
}

const HEADING_LINES = [
  { text: 'DIGITAL CAPABILITIES', orange: false },
  { text: 'BUILT FOR BUSINESSES', orange: true },
]

export default function AboutSection() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section
      id="about"
      className="about-section"
      aria-labelledby="about-heading"
    >
      <div className="vista-container">
        <div className="about-split">
          {/* Left Column: Editorial Heading + Business Story */}
          <div className="about-copy-col">
            <motion.span
              className="vista-eyebrow"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
            >
              {ABOUT_CONTENT.eyebrow}
            </motion.span>

            <h2 id="about-heading" className="vista-section-title about-heading">
              {HEADING_LINES.map((line, index) => (
                <span key={line.text} className="about-heading-line-wrap">
                  <motion.span
                    className={`about-heading-line ${line.orange ? 'vista-text-orange' : ''}`}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 38 }}
                    whileInView={
                      prefersReducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: [0, 1, 1], y: [38, -6, 0] }
                    }
                    viewport={{ once: true, amount: 0.25 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : {
                            duration: 0.72,
                            times: [0, 0.72, 1],
                            delay: 0.08 + index * 0.12,
                            ease: BOUNCE_EASE,
                          }
                    }
                  >
                    {line.text}
                  </motion.span>
                </span>
              ))}
            </h2>

            <motion.div
              className="about-prose"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.22, ease: EDITORIAL_EASE }}
            >
              <p>
                Vista Technologies is a{' '}
                <strong className="about-highlight">digital solutions company</strong>{' '}
                dedicated to helping businesses build, organize, and grow a dependable
                presence online.
              </p>

              <p>
                We deliver practical capabilities across{' '}
                <strong className="about-highlight">website development</strong>,{' '}
                <strong className="about-highlight">SEO</strong>,{' '}
                <strong className="about-highlight">digital marketing</strong>,{' '}
                <strong className="about-highlight">digital account and page management</strong>,
                and creative digital solutions across platforms including YouTube,
                Instagram, and Facebook.
              </p>

              <p>
                From structured web architecture to active channel execution, our
                focus is turning ideas into coherent digital systems that support
                real commercial growth.
              </p>
            </motion.div>

            <motion.div
              className="about-summary-bar"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.3, ease: EDITORIAL_EASE }}
            >
              <div className="about-summary-item">
                <span className="about-summary-label">APPROACH</span>
                <span className="about-summary-value">Unified Web, Search &amp; Channel Execution</span>
              </div>
              <div className="about-summary-item">
                <span className="about-summary-label">BUILT FOR</span>
                <span className="about-summary-value">Businesses, Brands &amp; Creators</span>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Structured Capability Stack */}
          <div className="about-capabilities-col" aria-label="Core Digital Services">
            {ABOUT_CONTENT.capabilities.map((cap, idx) => {
              const Icon = ICON_MAP[cap.icon] || Layers
              const isDarkFeatured = idx === 0

              return (
                <motion.article
                  key={cap.id}
                  className={`about-cap-card ${isDarkFeatured ? 'is-featured' : ''}`}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.52,
                    delay: idx * 0.06,
                    ease: EDITORIAL_EASE,
                  }}
                >
                  <div className="about-cap-card__icon">
                    <Icon size={20} strokeWidth={2} aria-hidden="true" />
                  </div>

                  <div className="about-cap-card__body">
                    <div className="about-cap-card__top">
                      <h3 className="about-cap-card__title">{cap.title}</h3>
                      <span className="about-cap-card__index">{cap.index}</span>
                    </div>
                    <p className="about-cap-card__desc">{cap.detail}</p>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
