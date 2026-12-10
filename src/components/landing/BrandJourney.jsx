import React, {
    useCallback,
    useRef,
} from 'react'

import {
    useMotionValueEvent,
    useScroll,
} from 'motion/react'

import BrandIntro from './BrandIntro'
import LandingHero from './LandingHero'
import InteractiveVTLogo from './InteractiveVTLogo'

import './BrandJourney.css'


function clamp(value, min, max) {
    return Math.max(
        min,
        Math.min(max, value)
    )
}


/* ==========================================================================
   BRAND JOURNEY

   ONE visual VT owns the complete sequence:

   0.00
     Centered interactive VT

   0.18
     VT begins dissolving

   0.30
     Particles separate

   0.40
     Particle cloud starts travelling

   0.60
     Cloud reaches hero-right

   0.68
     Particles reform

   0.78
     Complete VT

   0.82
     Interactive hero hold

   0.90+
     Second dissolve toward About
   ========================================================================== */

export default function BrandJourney() {
    const journeyRef =
        useRef(null)

    const overlayRef =
        useRef(null)

    const introTargetRef =
        useRef(null)

    const heroTargetRef =
        useRef(null)


    /*
     * Shared progress.
     *
     * InteractiveVTLogo reads this ref directly
     * inside its animation loop, so React does
     * not need to re-render on every scroll frame.
     */

    const journeyProgressRef =
        useRef(0)


    /*
     * Shared pointer state.
     *
     * The exact same VT therefore reacts to the
     * pointer in both its intro and hero positions.
     */

    const pointerStateRef =
        useRef({
            active: false,

            clientX: 0,
            clientY: 0,

            normX: 0,
            normY: 0,
        })


    /* ==========================================================================
       JOURNEY SCROLL
       ========================================================================== */

    const {
        scrollYProgress,
    } = useScroll({
        target: journeyRef,

        offset: [
            'start start',
            'end end',
        ],
    })


    useMotionValueEvent(
        scrollYProgress,
        'change',
        (latest) => {
            journeyProgressRef.current =
                clamp(
                    latest,
                    0,
                    1
                )
        }
    )


    /* ==========================================================================
       POINTER
       ========================================================================== */

    const updatePointer =
        useCallback(
            (
                clientX,
                clientY
            ) => {
                const journey =
                    journeyRef.current


                if (!journey) {
                    return
                }


                const rect =
                    journey.getBoundingClientRect()


                /*
                 * Normalization is relative to the viewport-sized
                 * cinematic layer rather than one individual section.
                 */

                const normX =
                    (
                        clientX /
                        Math.max(
                            window.innerWidth,
                            1
                        ) -
                        0.5
                    ) *
                    2


                const normY =
                    (
                        clientY /
                        Math.max(
                            window.innerHeight,
                            1
                        ) -
                        0.5
                    ) *
                    2


                pointerStateRef.current = {
                    active: true,

                    clientX,
                    clientY,

                    normX:
                        clamp(
                            normX,
                            -1,
                            1
                        ),

                    normY:
                        clamp(
                            normY,
                            -1,
                            1
                        ),
                }
            },
            []
        )


    const handlePointerMove =
        useCallback(
            (event) => {
                updatePointer(
                    event.clientX,
                    event.clientY
                )
            },
            [
                updatePointer,
            ]
        )


    const handlePointerLeave =
        useCallback(
            () => {
                pointerStateRef.current = {
                    ...pointerStateRef.current,

                    active: false,
                }
            },
            []
        )


    /* ==========================================================================
       MARKUP
       ========================================================================== */

    return (
        <div
            id="home"
            ref={journeyRef}
            className="brand-journey"
            onPointerMove={
                handlePointerMove
            }
            onPointerDown={
                handlePointerMove
            }
            onPointerLeave={
                handlePointerLeave
            }
            onPointerCancel={
                handlePointerLeave
            }
        >
            {/* ================================================================
          VISUAL SECTIONS

          These remain responsible for typography,
          buttons, backgrounds, layout, etc.

          They will no longer own separate VT canvases
          after the next replacements.
          ================================================================ */}

            <BrandIntro
                vtTargetRef={
                    introTargetRef
                }
            />


            <LandingHero
                vtTargetRef={
                    heroTargetRef
                }
            />


            {/* ================================================================
          ONE SHARED VT LAYER

          This is the important architectural change.

          There is only ONE InteractiveVTLogo instance
          for Intro + Hero.
          ================================================================ */}

            <div
                ref={overlayRef}
                className="brand-journey__vt-layer"
                aria-hidden="false"
            >
                <div className="brand-journey__vt-viewport">

                    <InteractiveVTLogo
                        pointerStateRef={
                            pointerStateRef
                        }

                        journeyProgressRef={
                            journeyProgressRef
                        }

                        introTargetRef={
                            introTargetRef
                        }

                        heroTargetRef={
                            heroTargetRef
                        }

                        mode="journey"

                        tone="light"
                    />

                </div>
            </div>
        </div>
    )
}