import React, {
    useCallback,
    useRef,
} from 'react'

import {
    motion,
    useScroll,
    useMotionValueEvent,
} from 'motion/react'

import './BrandIntro.css'


const INTRO_EASE = [
    0.16,
    1,
    0.3,
    1,
]


function clamp(
    value,
    min,
    max
) {
    return Math.max(
        min,
        Math.min(max, value)
    )
}


function smoothstep(
    edge0,
    edge1,
    value
) {
    const t =
        clamp(
            (value - edge0) /
            (edge1 - edge0),
            0,
            1
        )

    return (
        t *
        t *
        (3 - 2 * t)
    )
}


/* ==========================================================================
   MAGNETIC WORD
   ========================================================================== */

function MagneticWord({
    text,
    side,
    wordRef,
}) {
    return (
        <motion.div
            ref={wordRef}
            className={`brand-word brand-word--${side}`}
            initial={{
                opacity: 0,
                x:
                    side === 'left'
                        ? -34
                        : 34,
            }}
            animate={{
                opacity: 1,
                x: 0,
            }}
            transition={{
                duration: 0.9,
                delay: 0.18,
                ease: INTRO_EASE,
            }}
            aria-label={text}
        >
            {/* Orange depth copy */}

            <span
                className="brand-word__depth"
                aria-hidden="true"
            >
                {text
                    .split('')
                    .map(
                        (
                            letter,
                            index
                        ) => (
                            <span
                                key={`depth-${index}`}
                                className="brand-word__depth-letter"
                            >
                                {letter}
                            </span>
                        )
                    )}
            </span>


            {/* Main word */}

            <span
                className="brand-word__main"
                aria-hidden="true"
            >
                {text
                    .split('')
                    .map(
                        (
                            letter,
                            index
                        ) => (
                            <span
                                key={`${letter}-${index}`}
                                className="brand-word__letter"
                                data-letter={letter}
                                data-letter-index={index}
                            >
                                {letter}
                            </span>
                        )
                    )}
            </span>


            <span
                className="brand-word__accent"
                aria-hidden="true"
            />
        </motion.div>
    )
}


/* ==========================================================================
   BRAND INTRO

   IMPORTANT:

   This component no longer renders its own InteractiveVTLogo.

   It only provides the physical destination box for the ONE shared VT
   controlled by BrandJourney.
   ========================================================================== */

export default function BrandIntro({
    vtTargetRef,
}) {
    const introRef =
        useRef(null)

    const stickyRef =
        useRef(null)

    const vistaRef =
        useRef(null)

    const technologiesRef =
        useRef(null)

    const bottomRef =
        useRef(null)

    const vtWrapRef =
        useRef(null)


    /* ==========================================================================
       INTRO SCROLL PROGRESS
  
       This now controls only the intro presentation:
       typography, bottom label, ring and background.
  
       The actual VT / particles are controlled by BrandJourney.
       ========================================================================== */

    const {
        scrollYProgress,
    } = useScroll({
        target: introRef,

        offset: [
            'start start',
            'end end',
        ],
    })


    useMotionValueEvent(
        scrollYProgress,
        'change',
        (latest) => {
            const p =
                clamp(
                    latest,
                    0,
                    1
                )


            /* ======================================================================
               TEXT EXIT
               ====================================================================== */

            const textExit =
                smoothstep(
                    0.10,
                    0.40,
                    p
                )


            /* VISTA moves left */

            if (
                vistaRef.current
            ) {
                vistaRef.current.style.opacity =
                    String(
                        1 -
                        textExit
                    )

                vistaRef.current.style.translate =
                    `${-90 * textExit}px ${-8 * textExit
                    }px`
            }


            /* TECHNOLOGIES moves right */

            if (
                technologiesRef.current
            ) {
                technologiesRef.current.style.opacity =
                    String(
                        1 -
                        textExit
                    )

                technologiesRef.current.style.translate =
                    `${90 * textExit}px ${-8 * textExit
                    }px`
            }


            /* ======================================================================
               BOTTOM LABEL EXIT
               ====================================================================== */

            const bottomExit =
                smoothstep(
                    0.06,
                    0.28,
                    p
                )


            if (
                bottomRef.current
            ) {
                bottomRef.current.style.opacity =
                    String(
                        1 -
                        bottomExit
                    )

                bottomRef.current.style.translate =
                    `-50% ${12 * bottomExit
                    }px`
            }


            /* ======================================================================
               TARGET / RING RESPONSE
      
               This moves only the measurement target and its decorative ring.
      
               The shared WebGL VT will read this target's real DOM position.
               ====================================================================== */

            const vtLift =
                smoothstep(
                    0.18,
                    0.64,
                    p
                )


            if (
                vtWrapRef.current
            ) {
                vtWrapRef.current.style.translate =
                    `0px ${-18 * vtLift
                    }px`
            }


            /* ======================================================================
               BACKGROUND RESPONSE
               ====================================================================== */

            if (
                stickyRef.current
            ) {
                const backgroundExit =
                    smoothstep(
                        0.62,
                        1,
                        p
                    )

                stickyRef.current.style.setProperty(
                    '--intro-exit',
                    backgroundExit.toFixed(4)
                )
            }
        }
    )


    /* ==========================================================================
       MAGNETIC TEXT HELPERS
       ========================================================================== */

    const resetWord =
        useCallback(
            (word) => {
                if (!word) {
                    return
                }


                word.style.setProperty(
                    '--light-x',
                    '50%'
                )

                word.style.setProperty(
                    '--light-y',
                    '50%'
                )

                word.style.setProperty(
                    '--depth-x',
                    '0px'
                )

                word.style.setProperty(
                    '--depth-y',
                    '0px'
                )

                word.style.setProperty(
                    '--word-energy',
                    '0'
                )


                const letters =
                    word.querySelectorAll(
                        '.brand-word__letter'
                    )


                letters.forEach(
                    (letter) => {
                        letter.style.transform =
                            'translate3d(0px, 0px, 0px) rotate(0deg)'
                    }
                )
            },
            []
        )


    const updateMagneticWord =
        useCallback(
            (
                word,
                clientX,
                clientY
            ) => {
                if (!word) {
                    return
                }


                const rect =
                    word.getBoundingClientRect()


                const closestX =
                    Math.max(
                        rect.left,
                        Math.min(
                            clientX,
                            rect.right
                        )
                    )


                const closestY =
                    Math.max(
                        rect.top,
                        Math.min(
                            clientY,
                            rect.bottom
                        )
                    )


                const dx =
                    clientX -
                    closestX


                const dy =
                    clientY -
                    closestY


                const distance =
                    Math.sqrt(
                        dx * dx +
                        dy * dy
                    )


                const activationDistance =
                    180


                const energy =
                    Math.max(
                        0,
                        1 -
                        distance /
                        activationDistance
                    )


                const localX =
                    (
                        (
                            clientX -
                            rect.left
                        ) /
                        rect.width
                    ) *
                    100


                const localY =
                    (
                        (
                            clientY -
                            rect.top
                        ) /
                        rect.height
                    ) *
                    100


                word.style.setProperty(
                    '--light-x',
                    `${localX}%`
                )

                word.style.setProperty(
                    '--light-y',
                    `${localY}%`
                )

                word.style.setProperty(
                    '--word-energy',
                    energy.toFixed(3)
                )


                const centerX =
                    rect.left +
                    rect.width / 2


                const centerY =
                    rect.top +
                    rect.height / 2


                const wordNormX =
                    (
                        clientX -
                        centerX
                    ) /
                    (
                        rect.width / 2
                    )


                const wordNormY =
                    (
                        clientY -
                        centerY
                    ) /
                    (
                        rect.height / 2
                    )


                word.style.setProperty(
                    '--depth-x',
                    `${-wordNormX *
                    energy *
                    7
                    }px`
                )

                word.style.setProperty(
                    '--depth-y',
                    `${-wordNormY *
                    energy *
                    4
                    }px`
                )


                const letters =
                    word.querySelectorAll(
                        '.brand-word__letter'
                    )


                letters.forEach(
                    (letter) => {
                        const letterRect =
                            letter.getBoundingClientRect()


                        const letterCenterX =
                            letterRect.left +
                            letterRect.width /
                            2


                        const letterCenterY =
                            letterRect.top +
                            letterRect.height /
                            2


                        const letterDx =
                            clientX -
                            letterCenterX


                        const letterDy =
                            clientY -
                            letterCenterY


                        const letterDistance =
                            Math.sqrt(
                                letterDx *
                                letterDx +
                                letterDy *
                                letterDy
                            )


                        const letterRadius =
                            150


                        const letterEnergy =
                            Math.max(
                                0,
                                1 -
                                letterDistance /
                                letterRadius
                            ) *
                            energy


                        const moveX =
                            (
                                letterDx /
                                letterRadius
                            ) *
                            letterEnergy *
                            10


                        const moveY =
                            (
                                letterDy /
                                letterRadius
                            ) *
                            letterEnergy *
                            8


                        const rotation =
                            (
                                letterDx /
                                letterRadius
                            ) *
                            letterEnergy *
                            2.5


                        letter.style.transform =
                            `
                translate3d(
                  ${moveX}px,
                  ${moveY}px,
                  0
                )
                rotate(
                  ${rotation}deg
                )
              `
                    }
                )
            },
            []
        )


    /* ==========================================================================
       POINTER
  
       BrandJourney owns the shared VT pointer.
  
       BrandIntro keeps these handlers only for its magnetic typography.
       ========================================================================== */

    const handlePointerMove =
        useCallback(
            (event) => {
                updateMagneticWord(
                    vistaRef.current,
                    event.clientX,
                    event.clientY
                )

                updateMagneticWord(
                    technologiesRef.current,
                    event.clientX,
                    event.clientY
                )
            },
            [
                updateMagneticWord,
            ]
        )


    const handlePointerLeave =
        useCallback(
            () => {
                resetWord(
                    vistaRef.current
                )

                resetWord(
                    technologiesRef.current
                )
            },
            [
                resetWord,
            ]
        )


    /* ==========================================================================
       MARKUP
       ========================================================================== */

    return (
        <section
            ref={introRef}
            className="brand-intro"
            aria-label="Vista Technologies Introduction"
        >
            <div
                ref={stickyRef}
                className="brand-intro__sticky"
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
                <div
                    className="brand-intro__grid"
                    aria-hidden="true"
                />


                <div
                    className="brand-intro__orb brand-intro__orb--one"
                    aria-hidden="true"
                />


                <div
                    className="brand-intro__orb brand-intro__orb--two"
                    aria-hidden="true"
                />


                {/* ==============================================================
            MAIN INTRO COMPOSITION
            ============================================================== */}

                <div className="brand-intro__composition">

                    <MagneticWord
                        text="VISTA"
                        side="left"
                        wordRef={
                            vistaRef
                        }
                    />


                    {/* ============================================================
              SHARED VT TARGET

              There is NO InteractiveVTLogo here anymore.

              This invisible box tells BrandJourney:

                  "The shared VT belongs here
                   during the intro."

              The decorative ring remains part of the intro.
              ============================================================ */}

                    <motion.div
                        ref={vtWrapRef}
                        className="brand-intro__vt"
                        initial={{
                            opacity: 0,
                            scale: 0.88,
                        }}
                        animate={{
                            opacity: 1,
                            scale: 1,
                        }}
                        transition={{
                            duration: 1,
                            delay: 0.04,
                            ease: INTRO_EASE,
                        }}
                    >
                        <div
                            className="brand-intro__vt-ring"
                            aria-hidden="true"
                        />


                        <div
                            ref={vtTargetRef}
                            className="brand-intro__vt-target"
                            aria-hidden="true"
                        />
                    </motion.div>


                    <MagneticWord
                        text="TECHNOLOGIES"
                        side="right"
                        wordRef={
                            technologiesRef
                        }
                    />
                </div>


                {/* ==============================================================
            BOTTOM META
            ============================================================== */}

                <motion.div
                    ref={bottomRef}
                    className="brand-intro__bottom"
                    initial={{
                        opacity: 0,
                        y: 10,
                    }}
                    animate={{
                        opacity: 1,
                        y: 0,
                    }}
                    transition={{
                        duration: 0.7,
                        delay: 0.9,
                        ease: INTRO_EASE,
                    }}
                >
                    <span className="brand-intro__bottom-label">
                        DIGITAL SOLUTIONS STUDIO
                    </span>


                    <span
                        className="brand-intro__bottom-line"
                        aria-hidden="true"
                    />


                    <span className="brand-intro__bottom-label">
                        SCROLL TO ENTER
                    </span>
                </motion.div>
            </div>
        </section>
    )
}