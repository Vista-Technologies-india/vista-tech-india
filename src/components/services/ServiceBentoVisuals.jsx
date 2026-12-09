import React from 'react'
import { Globe, Search, Play, Camera, PenTool, ArrowRight } from 'lucide-react'

export function ServiceBentoVisual({ item }) {
  switch (item.variant) {
    case 'featured':
      return (
        <div className="bento-visual bento-visual--browser" aria-hidden="true">
          <div className="bv-browser-bar">
            <span className="bv-dot" />
            <span className="bv-dot" />
            <span className="bv-dot" />
            <span className="bv-url">
              <Globe size={11} />
              <span>vistatechnologies.in</span>
            </span>
          </div>
          <div className="bv-browser-body">
            <div className="bv-browser-col-main">
              <span className="bv-skeleton bv-skeleton--accent" />
              <span className="bv-skeleton bv-skeleton--lg" />
              <span className="bv-skeleton bv-skeleton--md" />
              <div className="bv-chip-row">
                {item.highlights.map((label) => (
                  <span key={label} className="bv-mini-chip">
                    {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="bv-browser-col-side">
              <div className="bv-code-block">
                <span>{'<VistaLayout />'}</span>
                <span className="bv-code-muted">{'responsive: true'}</span>
                <span className="bv-code-cyan">{'status: ready'}</span>
              </div>
            </div>
          </div>
        </div>
      )

    case 'metric':
      return (
        <div className="bento-visual bento-visual--seo" aria-hidden="true">
          <div className="bv-seo-query">
            <Search size={13} />
            <span>search visibility &amp; organic reach</span>
          </div>
          <svg className="bv-seo-chart" viewBox="0 0 260 88" fill="none">
            <defs>
              <linearGradient id="bv-seo-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(34, 211, 238, 0.25)" />
                <stop offset="100%" stopColor="rgba(23, 101, 232, 0)" />
              </linearGradient>
            </defs>
            <path
              d="M8 72 C48 68, 72 54, 112 50 C148 46, 174 26, 252 14 L252 84 L8 84 Z"
              fill="url(#bv-seo-area)"
            />
            <path
              d="M8 72 C48 68, 72 54, 112 50 C148 46, 174 26, 252 14"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="112" cy="50" r="3.5" fill="#1765E8" stroke="#E0F2FE" strokeWidth="1.5" />
            <circle cx="252" cy="14" r="4" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
        </div>
      )

    case 'channels':
      return (
        <div className="bento-visual bento-visual--channels" aria-hidden="true">
          <div className="bv-channel-pill bv-channel-pill--yt">
            <Play size={13} />
            <span>YouTube</span>
          </div>
          <div className="bv-channel-pill bv-channel-pill--ig">
            <Camera size={13} />
            <span>Instagram</span>
          </div>
          <div className="bv-channel-pill bv-channel-pill--fb">
            <Globe size={13} />
            <span>Facebook</span>
          </div>
        </div>
      )

    case 'editorial':
      return (
        <div className="bento-visual bento-visual--editorial" aria-hidden="true">
          <div className="bv-frame-card">
            <div className="bv-frame-head">
              <PenTool size={13} />
              <span>Story &amp; Visual Pipeline</span>
            </div>
            <div className="bv-format-pills">
              {item.formats.map((f) => (
                <span key={f} className="bv-format-pill">
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>
      )

    case 'identity':
      return (
        <div className="bento-visual bento-visual--identity" aria-hidden="true">
          <div className="bv-specimen">
            <span className="bv-specimen-aa">Aa</span>
            <span className="bv-specimen-meta">Identity System</span>
          </div>
          <div className="bv-swatches">
            {item.swatches.map((hex) => (
              <span
                key={hex}
                className="bv-swatch"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      )

    case 'wide-flow':
      return (
        <div className="bento-visual bento-visual--flow" aria-hidden="true">
          {item.steps.map((step, idx) => (
            <React.Fragment key={step}>
              <div className="bv-flow-node">
                <span className="bv-flow-idx">{`0${idx + 1}`}</span>
                <span className="bv-flow-label">{step}</span>
              </div>
              {idx < item.steps.length - 1 && (
                <ArrowRight size={14} className="bv-flow-arrow" />
              )}
            </React.Fragment>
          ))}
        </div>
      )

    default:
      return null
  }
}
