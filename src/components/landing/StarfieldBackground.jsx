import React, { useEffect, useRef } from 'react'

const STAR_COLORS = [
  { r: 240, g: 245, b: 255, weight: 0.72 }, // Crisp soft white
  { r: 59, g: 130, b: 246, weight: 0.16 },  // Electric blue
  { r: 34, g: 211, b: 238, weight: 0.12 },  // Subtle cyan
]

function pickStarColor() {
  const roll = Math.random()
  let acc = 0
  for (const c of STAR_COLORS) {
    acc += c.weight
    if (roll <= acc) return c
  }
  return STAR_COLORS[0]
}

function createStar(width, height, randomY = true) {
  const depth = 0.2 + Math.random() * 0.8 // 0.2 (far) -> 1.0 (near)
  const color = pickStarColor()
  const isAccent = color.r !== 240

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -8 - Math.random() * 24,
    depth,
    radius: 0.45 + depth * (isAccent ? 1.15 : 0.95),
    speedY: 7 + depth * 22,
    driftX: (Math.random() - 0.5) * 3.5 * depth,
    baseAlpha: 0.22 + depth * 0.58,
    twinkleSpeed: 0.8 + Math.random() * 2.1,
    twinklePhase: Math.random() * Math.PI * 2,
    color,
    isAccent,
  }
}

export default function StarfieldBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let prefersReducedMotion = motionQuery.matches

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let stars = []
    let rafId = null
    let lastTime = performance.now()

    const computeStarCount = (w, h) => {
      if (w < 640) return 48
      if (w < 1024) return 75
      const areaFactor = Math.min(1.25, (w * h) / (1440 * 900))
      return Math.round(105 * areaFactor)
    }

    const initSize = () => {
      width = canvas.clientWidth || window.innerWidth
      height = canvas.clientHeight || window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const targetCount = computeStarCount(width, height)
      if (stars.length === 0) {
        stars = Array.from({ length: targetCount }, () =>
          createStar(width, height, true)
        )
      } else if (stars.length < targetCount) {
        while (stars.length < targetCount) {
          stars.push(createStar(width, height, true))
        }
      } else if (stars.length > targetCount) {
        stars.length = targetCount
      }
    }

    const renderFrame = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      const t = now * 0.001

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]

        if (!prefersReducedMotion) {
          s.y += s.speedY * dt
          s.x += s.driftX * dt

          if (s.y > height + 10) {
            s.y = -10
            s.x = Math.random() * width
          }
          if (s.x < -10) s.x = width + 10
          else if (s.x > width + 10) s.x = -10
        }

        const twinkle = prefersReducedMotion
          ? 0.85
          : 0.62 + 0.38 * Math.sin(t * s.twinkleSpeed + s.twinklePhase)
        const alpha = Math.max(0.08, Math.min(0.95, s.baseAlpha * twinkle))

        // Subtle halo for accent blue/cyan stars
        if (s.isAccent && s.depth > 0.45) {
          const glowRadius = s.radius * 4.2
          const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glowRadius)
          grad.addColorStop(0, `rgba(${s.color.r}, ${s.color.g}, ${s.color.b}, ${alpha * 0.42})`)
          grad.addColorStop(1, `rgba(${s.color.r}, ${s.color.g}, ${s.color.b}, 0)`)
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(s.x, s.y, glowRadius, 0, Math.PI * 2)
          ctx.fill()
        }

        // Star core
        ctx.fillStyle = `rgba(${s.color.r}, ${s.color.g}, ${s.color.b}, ${alpha})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame)
      }
    }

    const handleMotionChange = (e) => {
      prefersReducedMotion = e.matches
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      lastTime = performance.now()
      renderFrame(lastTime)
    }

    initSize()
    renderFrame(lastTime)

    const handleResize = () => {
      initSize()
      if (prefersReducedMotion) {
        renderFrame(performance.now())
      }
    }

    window.addEventListener('resize', handleResize, { passive: true })
    motionQuery.addEventListener('change', handleMotionChange)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', handleResize)
      motionQuery.removeEventListener('change', handleMotionChange)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="landing-starfield"
      aria-hidden="true"
    />
  )
}
