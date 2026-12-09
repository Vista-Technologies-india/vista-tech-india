import React, { useEffect, useRef, useState } from 'react'
import './CustomCursor.css'

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [tabindex]:not([tabindex="-1"]), .team-card'
const SPATIAL_3D_SELECTOR = '[data-cursor="3d"]'
const TEXT_INPUT_SELECTOR = 'input, textarea, select, [contenteditable="true"]'

export default function CustomCursor() {
  const [isEligibleDevice, setIsEligibleDevice] = useState(false)
  const rootRef = useRef(null)
  const dotRef = useRef(null)
  const ringRef = useRef(null)

  useEffect(() => {
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    const checkEligibility = () => {
      setIsEligibleDevice(pointerQuery.matches)
    }

    checkEligibility()
    pointerQuery.addEventListener('change', checkEligibility)

    if (!pointerQuery.matches) {
      return () => {
        pointerQuery.removeEventListener('change', checkEligibility)
      }
    }

    const root = rootRef.current
    const dot = dotRef.current
    const ring = ringRef.current
    if (!root || !dot || !ring) {
      return () => {
        pointerQuery.removeEventListener('change', checkEligibility)
      }
    }

    document.documentElement.classList.add('has-vista-cursor')

    let targetX = -100
    let targetY = -100
    let ringX = -100
    let ringY = -100
    let dotX = -100
    let dotY = -100
    let isVisible = false
    let rafId = null
    let lastTime = performance.now()

    const setCursorVariant = (variant) => {
      root.dataset.variant = variant
    }

    const handlePointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        root.classList.remove('is-visible')
        isVisible = false
        return
      }

      targetX = e.clientX
      targetY = e.clientY

      if (!isVisible) {
        ringX = targetX
        ringY = targetY
        dotX = targetX
        dotY = targetY
        isVisible = true
        root.classList.add('is-visible')
      }

      const target = e.target
      if (target instanceof Element) {
        if (target.closest(TEXT_INPUT_SELECTOR)) {
          setCursorVariant('hidden')
        } else if (target.closest(SPATIAL_3D_SELECTOR)) {
          setCursorVariant('3d')
        } else if (target.closest(INTERACTIVE_SELECTOR)) {
          setCursorVariant('interactive')
        } else {
          setCursorVariant('default')
        }
      }
    }

    const handlePointerDown = () => {
      root.classList.add('is-pressed')
    }

    const handlePointerUp = () => {
      root.classList.remove('is-pressed')
    }

    const handlePointerLeave = () => {
      isVisible = false
      root.classList.remove('is-visible', 'is-pressed')
    }

    const animate = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      if (motionQuery.matches) {
        dotX = targetX
        dotY = targetY
        ringX = targetX
        ringY = targetY
      } else {
        const dotLerp = 1 - Math.exp(-36 * dt)
        const ringLerp = 1 - Math.exp(-15 * dt)

        dotX += (targetX - dotX) * dotLerp
        dotY += (targetY - dotY) * dotLerp
        ringX += (targetX - ringX) * ringLerp
        ringY += (targetY - ringY) * ringLerp
      }

      dot.style.transform = `translate3d(${dotX.toFixed(2)}px, ${dotY.toFixed(2)}px, 0) translate(-50%, -50%)`
      ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0) translate(-50%, -50%)`

      rafId = window.requestAnimationFrame(animate)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
    window.addEventListener('pointerup', handlePointerUp, { passive: true })
    document.addEventListener('mouseleave', handlePointerLeave)
    window.addEventListener('blur', handlePointerLeave)

    rafId = window.requestAnimationFrame(animate)

    return () => {
      document.documentElement.classList.remove('has-vista-cursor')
      if (rafId) window.cancelAnimationFrame(rafId)
      pointerQuery.removeEventListener('change', checkEligibility)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('pointerup', handlePointerUp)
      document.removeEventListener('mouseleave', handlePointerLeave)
      window.removeEventListener('blur', handlePointerLeave)
    }
  }, [isEligibleDevice])

  if (!isEligibleDevice) return null

  return (
    <div
      ref={rootRef}
      className="vista-custom-cursor"
      data-variant="default"
      aria-hidden="true"
    >
      <div ref={ringRef} className="vista-cursor-ring">
        <span className="vista-cursor-ring__inner" />
      </div>
      <div ref={dotRef} className="vista-cursor-dot" />
    </div>
  )
}
