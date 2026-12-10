import React, {
  useEffect,
  useState,
} from 'react'

import {
  motion,
} from 'motion/react'

import {
  ArrowDown,
  ArrowUpRight,
  Layers,
} from 'lucide-react'

import './LandingHero.css'


const EDITORIAL_EASE = [
  0.16,
  1,
  0.3,
  1,
]


const CAPABILITY_TAGS = [
  'Website Development',
  'Search Engine Optimization',
  'Digital Marketing',
  'Account & Page Management',
  'Creative Digital Solutions',
]


/* ==========================================================================
   LANDING HERO

   IMPORTANT:

   LandingHero no longer creates its own WebGL VT.

   It provides the heroTargetRef destination to BrandJourney.

   The ONE shared VT will physically travel:

   Intro center
        ↓
   particles
        ↓
   heroTargetRef
        ↓
   reformed VT
        ↓
   second dissolve
   ========================================================================== */

export default function LandingHero({
  vtTargetRef,
}) {
  const [
    hasScrolled,
    setHasScrolled,
  ] = useState(false)


  /* ==========================================================================
     SCROLL INDICATOR
     ========================================================================== */

  useEffect(() => {
    const handleScroll =
      () => {
        setHasScrolled(
          window.scrollY > 40
        )
      }


    handleScroll()


    window.addEventListener(
      'scroll',
      handleScroll,
      {
        passive: true,
      }
    )


    return () => {
      window.removeEventListener(
        'scroll',
        handleScroll
      )
    }
  }, [])


  /* ==========================================================================
     SCROLL TO ABOUT
     ========================================================================== */

  const handleScrollExplore =
    () => {
      const about =
        document.getElementById(
          'about'
        )


      if (about) {
        about.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }
    }


  /* ==========================================================================
     MARKUP
     ========================================================================== */

  return (
    <section
      className="hero-section hero-section--cinematic"
      aria-label="Vista Technologies Hero"
    >
      {/* ================================================================
          ORIGINAL HERO BACKGROUND
          ================================================================ */}

      <div
        className="hero-grid-bg"
        aria-hidden="true"
      />


      <div className="vista-container hero-inner">

        <div className="hero-split">

          {/* ============================================================
              HERO COPY
              ============================================================ */}

          <div className="hero-copy-col">

            <motion.div
              className="hero-eyebrow-wrap"
              initial={{
                opacity: 0,
                y: 18,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: false,
                amount: 0.35,
              }}
              transition={{
                duration: 0.55,
                delay: 0.05,
                ease: EDITORIAL_EASE,
              }}
            >
              <span className="vista-eyebrow">
                DIGITAL SOLUTIONS STUDIO
              </span>
            </motion.div>


            <motion.h1
              className="hero-headline"
              initial={{
                opacity: 0,
                y: 28,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: false,
                amount: 0.2,
              }}
              transition={{
                duration: 0.78,
                delay: 0.10,
                ease: EDITORIAL_EASE,
              }}
            >
              Building{' '}

              <span className="vista-text-orange">
                Digital Experiences
              </span>

              {' '}That Move Businesses{' '}

              <span className="vista-text-orange">
                Forward.
              </span>
            </motion.h1>


            <motion.p
              className="hero-supporting"
              initial={{
                opacity: 0,
                y: 20,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: false,
                amount: 0.25,
              }}
              transition={{
                duration: 0.68,
                delay: 0.18,
                ease: EDITORIAL_EASE,
              }}
            >
              We turn ideas into meaningful
              digital solutions that help
              businesses grow.
            </motion.p>


            <motion.div
              className="hero-actions"
              initial={{
                opacity: 0,
                y: 18,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: false,
                amount: 0.25,
              }}
              transition={{
                duration: 0.65,
                delay: 0.24,
                ease: EDITORIAL_EASE,
              }}
            >
              <a
                href="#services"
                className="vista-btn vista-btn--orange"
              >
                <Layers
                  size={16}
                  aria-hidden="true"
                />

                <span>
                  Explore Services
                </span>
              </a>


              <a
                href="#contact"
                className="vista-btn vista-btn--outline"
              >
                <span>
                  Start a Project
                </span>

                <ArrowUpRight
                  size={16}
                  aria-hidden="true"
                />
              </a>
            </motion.div>


            <motion.ul
              className="hero-capabilities"
              aria-label="Core Digital Disciplines"
              initial={{
                opacity: 0,
                y: 12,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: false,
                amount: 0.2,
              }}
              transition={{
                duration: 0.65,
                delay: 0.30,
                ease: EDITORIAL_EASE,
              }}
            >
              {CAPABILITY_TAGS.map(
                (tag) => (
                  <li
                    key={tag}
                    className="hero-capability-pill"
                  >
                    <span
                      className="hero-capability-dot"
                      aria-hidden="true"
                    />

                    <span>
                      {tag}
                    </span>
                  </li>
                )
              )}
            </motion.ul>
          </div>


          {/* ============================================================
              HERO VT DESTINATION

              NO WebGL canvas is created here.

              This box is the destination measured by BrandJourney.

              The shared VT will move from the intro target to this target.
              ============================================================ */}

          <div className="hero-reveal-col hero-reveal-col--reform">

            <div
              className="hero-vt-reform-field"
              aria-hidden="true"
            />


            <motion.div
              className="hero-vt-arrival"
              initial={{
                opacity: 0,
                scale: 0.94,
              }}
              whileInView={{
                opacity: 1,
                scale: 1,
              }}
              viewport={{
                once: false,
                amount: 0.08,
              }}
              transition={{
                duration: 0.85,
                ease: EDITORIAL_EASE,
              }}
            >
              <div
                ref={vtTargetRef}
                className="hero-vt-target"
                aria-hidden="true"
              />
            </motion.div>
          </div>
        </div>


        {/* ================================================================
            SCROLL TO ABOUT
            ================================================================ */}

        <div
          className={
            `hero-scroll-row ${hasScrolled
              ? 'is-dimmed'
              : ''
            }`
          }
        >
          <button
            type="button"
            className="hero-scroll-btn"
            onClick={
              handleScrollExplore
            }
            aria-label="Scroll to explore About Vista Technologies"
          >
            <span className="hero-scroll-text">
              SCROLL TO EXPLORE
            </span>


            <motion.span
              className="hero-scroll-arrow"
              animate={{
                y: [
                  0,
                  5,
                  0,
                ],
              }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              aria-hidden="true"
            >
              <ArrowDown
                size={15}
              />
            </motion.span>
          </button>
        </div>
      </div>
    </section>
  )
}