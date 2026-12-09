import React from 'react'

export function WhyVistaSymbol({ symbol }) {
  switch (symbol) {
    case 'connected':
      return (
        <svg viewBox="0 0 64 64" className="why-symbol-svg" aria-hidden="true">
          <defs>
            <linearGradient id="why-grad-conn" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#1765E8" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="20" className="why-svg-orbit" />
          <line x1="32" y1="32" x2="17" y2="19" className="why-svg-link" />
          <line x1="32" y1="32" x2="49" y2="21" className="why-svg-link" />
          <line x1="32" y1="32" x2="20" y2="47" className="why-svg-link" />
          <line x1="32" y1="32" x2="47" y2="45" className="why-svg-link" />
          <circle cx="17" cy="19" r="4" className="why-svg-node" />
          <circle cx="49" cy="21" r="4" className="why-svg-node" />
          <circle cx="20" cy="47" r="4" className="why-svg-node" />
          <circle cx="47" cy="45" r="4" className="why-svg-node" />
          <circle cx="32" cy="32" r="6.5" fill="url(#why-grad-conn)" className="why-svg-core" />
        </svg>
      )

    case 'ideas':
      return (
        <svg viewBox="0 0 64 64" className="why-symbol-svg" aria-hidden="true">
          <defs>
            <linearGradient id="why-grad-ideas" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1765E8" />
              <stop offset="100%" stopColor="#67E8F9" />
            </linearGradient>
          </defs>
          {/* Isometric 3D cube/prism */}
          <polygon points="32,10 52,21 32,32 12,21" className="why-svg-facet-top" />
          <polygon points="12,21 32,32 32,54 12,43" className="why-svg-facet-left" />
          <polygon points="52,21 52,43 32,54 32,32" className="why-svg-facet-right" />
          <circle cx="32" cy="21" r="3" fill="url(#why-grad-ideas)" className="why-svg-core" />
        </svg>
      )

    case 'brand':
      return (
        <svg viewBox="0 0 64 64" className="why-symbol-svg" aria-hidden="true">
          <defs>
            <linearGradient id="why-grad-brand" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#1765E8" />
            </linearGradient>
          </defs>
          {/* Layered architectural frame & central diamond identity */}
          <rect x="13" y="13" width="38" height="38" rx="9" className="why-svg-orbit" />
          <polygon points="32,17 47,32 32,47 17,32" className="why-svg-facet-top" />
          <polygon points="32,24 40,32 32,40 24,32" fill="url(#why-grad-brand)" className="why-svg-core" />
        </svg>
      )

    case 'growth':
      return (
        <svg viewBox="0 0 64 64" className="why-symbol-svg" aria-hidden="true">
          <defs>
            <linearGradient id="why-grad-growth" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1765E8" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          <rect x="13" y="38" width="8" height="14" rx="2.5" className="why-svg-pillar" />
          <rect x="27" y="29" width="8" height="23" rx="2.5" className="why-svg-pillar" />
          <rect x="41" y="19" width="8" height="33" rx="2.5" fill="url(#why-grad-growth)" className="why-svg-pillar-accent" />
          <path d="M14 27L29 18L44 12" className="why-svg-link-bright" />
          <polyline points="38,11 45,11.5 43.5,18" className="why-svg-link-bright" />
        </svg>
      )

    default:
      return null
  }
}
