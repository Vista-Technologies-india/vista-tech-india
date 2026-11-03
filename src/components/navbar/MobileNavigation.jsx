import React, { useState, useEffect } from 'react'
import {
  X,
  ChevronDown,
  ArrowUpRight,
  Globe,
  Palette,
  TrendingUp,
  Cpu,
  ShieldCheck,
  Sparkles,
  Briefcase,
  BookOpen,
} from 'lucide-react'
import VistaWordmark from './VistaWordmark'

const ICON_MAP = {
  Globe,
  Palette,
  TrendingUp,
  Cpu,
  ShieldCheck,
  Sparkles,
  Briefcase,
  BookOpen,
}

export default function MobileNavigation({
  isOpen,
  onClose,
  links,
  services,
  work,
  cta,
  activeLink,
  onNavigate,
}) {
  const [expandedSection, setExpandedSection] = useState(null)

  const toggleSection = (id) => {
    setExpandedSection((prev) => (prev === id ? null : id))
  }

  // Prevent background scrolling when mobile menu is open and handle Escape key
  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="mobile-nav-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Navigation Menu"
    >
      <div className="mobile-nav-panel">
        {/* Header Bar */}
        <div className="mobile-nav-panel__header">
          <VistaWordmark onClick={onClose} />
          <button
            type="button"
            className="mobile-nav-close-btn"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation Content Area */}
        <div className="mobile-nav-panel__content">
          <ul className="mobile-nav-list">
            {links.map((link) => {
              const isActive = activeLink === link.id
              const isExpanded = expandedSection === link.id

              if (link.hasDropdown) {
                const subItems = link.dropdownType === 'services' ? services : work

                return (
                  <li key={link.id} className="mobile-nav-item mobile-nav-item--accordion">
                    <button
                      type="button"
                      className={`mobile-accordion-trigger ${isActive ? 'active' : ''} ${
                        isExpanded ? 'expanded' : ''
                      }`}
                      onClick={() => toggleSection(link.id)}
                      aria-expanded={isExpanded}
                    >
                      <span className="mobile-nav-label">{link.label}</span>
                      <ChevronDown
                        size={18}
                        className={`accordion-chevron ${isExpanded ? 'rotated' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    {isExpanded && (
                      <div className="mobile-accordion-body">
                        {subItems.map((item) => {
                          const Icon = ICON_MAP[item.icon] || Globe

                          return (
                            <a
                              key={item.id}
                              href={item.href}
                              className="mobile-subitem"
                              onClick={() => {
                                onNavigate?.(link.id)
                                onClose()
                              }}
                            >
                              <div className="mobile-subitem__icon">
                                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                              </div>
                              <div className="mobile-subitem__info">
                                <span className="mobile-subitem__title">{item.title}</span>
                                <span className="mobile-subitem__desc">{item.description}</span>
                              </div>
                            </a>
                          )
                        })}
                      </div>
                    )}
                  </li>
                )
              }

              return (
                <li key={link.id} className="mobile-nav-item">
                  <a
                    href={link.href}
                    className={`mobile-direct-link ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      onNavigate?.(link.id)
                      onClose()
                    }}
                  >
                    <span className="mobile-nav-label">{link.label}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Footer CTA */}
        <div className="mobile-nav-panel__footer">
          <a
            href={cta.href}
            className="mobile-cta-button"
            onClick={() => {
              onNavigate?.('contact')
              onClose()
            }}
          >
            <span>{cta.label}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  )
}

