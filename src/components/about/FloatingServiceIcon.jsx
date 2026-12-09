import React, { useRef, useCallback } from 'react'
import { ServiceIconGlyph } from './ServiceIconGlyphs'

export default function FloatingServiceIcon({ item }) {
  const cardRef = useRef(null)

  const handlePointerMove = useCallback((e) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2

    const tiltX = (-ny * 14).toFixed(2)
    const tiltY = (nx * 14).toFixed(2)
    const spotX = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1)
    const spotY = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1)

    el.style.setProperty('--tilt-x', `${tiltX}deg`)
    el.style.setProperty('--tilt-y', `${tiltY}deg`)
    el.style.setProperty('--spot-x', `${spotX}%`)
    el.style.setProperty('--spot-y', `${spotY}%`)
  }, [])

  const handlePointerLeave = useCallback(() => {
    const el = cardRef.current
    if (!el) return
    el.style.setProperty('--tilt-x', `${item.restRotate.x}deg`)
    el.style.setProperty('--tilt-y', `${item.restRotate.y}deg`)
    el.style.setProperty('--spot-x', '50%')
    el.style.setProperty('--spot-y', '25%')
  }, [item.restRotate.x, item.restRotate.y])

  return (
    <div
      className={`floating-icon-slot ${item.positionClass}`}
      style={{
        '--float-duration': `${item.floatDuration}s`,
        '--float-delay': `${item.floatDelay}s`,
        '--rest-z': `${item.restRotate.z}deg`,
      }}
    >
      <div className="floating-icon-bob">
        <div
          ref={cardRef}
          className={`floating-icon-card floating-icon-card--${item.id} floating-icon-card--${item.size}`}
          data-cursor="3d"
          style={{
            '--tilt-x': `${item.restRotate.x}deg`,
            '--tilt-y': `${item.restRotate.y}deg`,
            '--spot-x': '50%',
            '--spot-y': '25%',
          }}
          tabIndex={0}
          role="figure"
          aria-label={`${item.label} — ${item.shortTag}`}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onBlur={handlePointerLeave}
        >
          {/* Ambient glow layer underneath 3D plane */}
          <span className="floating-icon-card__glow" aria-hidden="true" />

          {/* Back 3D depth rim */}
          <span className="floating-icon-card__depth" aria-hidden="true" />

          {/* Interactive glass-prism surface + dynamic cursor sheen */}
          <div className="floating-icon-card__face">
            <span className="floating-icon-card__sheen" aria-hidden="true" />
            <div className="floating-icon-card__glyph-wrap">
              <ServiceIconGlyph id={item.id} />
            </div>
          </div>

          {/* Crisp floating caption */}
          <div className="floating-icon-card__caption">
            <span className="floating-icon-card__title">{item.label}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
