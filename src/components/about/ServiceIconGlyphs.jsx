import React from 'react'

export function ServiceIconGlyph({ id }) {
  switch (id) {
    case 'youtube':
      return (
        <svg viewBox="0 0 64 64" className="service-glyph service-glyph--youtube" aria-hidden="true">
          <rect
            x="6"
            y="14"
            width="52"
            height="36"
            rx="11"
            className="glyph-surface"
          />
          <polygon points="27,24 27,40 43,32" className="glyph-accent" />
        </svg>
      )

    case 'instagram':
      return (
        <svg viewBox="0 0 64 64" className="service-glyph service-glyph--instagram" aria-hidden="true">
          <defs>
            <linearGradient id="vista-ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="38%" stopColor="#DD2A7B" />
              <stop offset="72%" stopColor="#8134AF" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect
            x="10"
            y="10"
            width="44"
            height="44"
            rx="13"
            className="glyph-ig-frame"
          />
          <circle cx="32" cy="32" r="10.5" className="glyph-ig-ring" />
          <circle cx="44.5" cy="19.5" r="2.8" className="glyph-ig-dot" />
        </svg>
      )

    case 'facebook':
      return (
        <svg viewBox="0 0 64 64" className="service-glyph service-glyph--facebook" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" rx="14" className="glyph-surface" />
          <path
            d="M35.5 56V36.8h6.3l1-7.4h-7.3v-4.7c0-2.1.6-3.6 3.7-3.6h3.9v-6.6c-.7-.1-3-.3-5.7-.3-5.6 0-9.5 3.4-9.5 9.8v5.4h-6.4v7.4h6.4V56h7.6z"
            className="glyph-accent"
          />
        </svg>
      )

    case 'web-dev':
      return (
        <svg viewBox="0 0 64 64" className="service-glyph service-glyph--webdev" aria-hidden="true">
          <defs>
            <linearGradient id="vista-webdev-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#1765E8" />
            </linearGradient>
          </defs>
          {/* Back depth plane */}
          <rect x="12" y="10" width="44" height="36" rx="7" className="glyph-backplate" />
          {/* Main browser window */}
          <rect x="8" y="15" width="46" height="37" rx="7" className="glyph-window" />
          <line x1="8" y1="25" x2="54" y2="25" className="glyph-divider" />
          <circle cx="15" cy="20" r="1.7" className="glyph-dot" />
          <circle cx="21" cy="20" r="1.7" className="glyph-dot" />
          <circle cx="27" cy="20" r="1.7" className="glyph-dot" />
          {/* Code brackets </> */}
          <path d="M23 33l-5 5.5 5 5.5" className="glyph-stroke" />
          <path d="M39 33l5 5.5-5 5.5" className="glyph-stroke" />
          <line x1="33.5" y1="31.5" x2="28.5" y2="45.5" className="glyph-stroke-accent" />
        </svg>
      )

    case 'seo':
      return (
        <svg viewBox="0 0 64 64" className="service-glyph service-glyph--seo" aria-hidden="true">
          <defs>
            <linearGradient id="vista-seo-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1765E8" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          {/* Analytics bars */}
          <rect x="14" y="34" width="6" height="16" rx="2" className="glyph-bar" />
          <rect x="24" y="27" width="6" height="23" rx="2" className="glyph-bar" />
          <rect x="34" y="20" width="6" height="30" rx="2" className="glyph-bar-accent" />
          {/* Search lens + growth handle */}
          <circle cx="38" cy="25" r="12" className="glyph-lens" />
          <line x1="46.8" y1="33.8" x2="55" y2="42" className="glyph-handle" />
          <path d="M12 24l10-8 7 4 11-9" className="glyph-trend" />
        </svg>
      )

    default:
      return null
  }
}
