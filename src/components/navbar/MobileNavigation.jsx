import React, { useEffect } from 'react'
import { X, ArrowUpRight } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import VistaWordmark from './VistaWordmark'

export default function MobileNavigation({
  isOpen,
  onClose,
  links,
  cta,
  activeLink,
  onNavigate,
}) {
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

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="mobile-nav-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <motion.div
            className="mobile-nav-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mobile-nav-panel__header">
              <VistaWordmark
                onClick={(e) => {
                  onNavigate('home', '#home', e)
                  onClose()
                }}
              />
              <button
                type="button"
                className="mobile-nav-close-btn"
                onClick={onClose}
                aria-label="Close navigation menu"
              >
                <X size={22} />
              </button>
            </div>

            <nav className="mobile-nav-panel__content" aria-label="Mobile Navigation Links">
              <ul className="mobile-nav-list">
                {links.map((link, idx) => {
                  const isActive = activeLink === link.id

                  return (
                    <li key={link.id} className="mobile-nav-item">
                      <a
                        href={link.href}
                        className={`mobile-nav-link ${isActive ? 'active' : ''}`}
                        onClick={(e) => {
                          onNavigate(link.id, link.href, e)
                          onClose()
                        }}
                      >
                        <span className="mobile-nav-index">0{idx + 1}</span>
                        <span className="mobile-nav-label">{link.label}</span>
                        <ArrowUpRight size={17} className="mobile-nav-arrow" aria-hidden="true" />
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>

            <div className="mobile-nav-panel__footer">
              <a
                href={cta.href}
                className="vista-btn vista-btn--orange mobile-cta-btn"
                onClick={(e) => {
                  onNavigate('contact', cta.href, e)
                  onClose()
                }}
              >
                <span>{cta.label}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
