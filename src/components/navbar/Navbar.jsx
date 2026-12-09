import React, { useState, useEffect, useCallback } from 'react'
import { Menu, ArrowUpRight } from 'lucide-react'
import VistaWordmark from './VistaWordmark'
import DesktopNavigation from './DesktopNavigation'
import MobileNavigation from './MobileNavigation'
import { NAVIGATION_DATA } from '../../data/navigation'
import './Navbar.css'

const SECTION_IDS = ['home', 'about', 'services', 'projects', 'contact']

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeLink, setActiveLink] = useState('home')

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY
      setIsScrolled(y > 16)

      const triggerY = window.innerHeight * 0.42
      let current = 'home'

      for (const id of SECTION_IDS) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= triggerY) {
          current = id
        }
      }

      setActiveLink(current)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleNavigate = useCallback((id, href, event) => {
    setActiveLink(id)

    if (id === 'home' || href === '#' || href === '#home') {
      event?.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (href && href.startsWith('#') && href.length > 1) {
      const target = document.getElementById(href.slice(1))
      if (target) {
        event?.preventDefault()
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }, [])

  return (
    <header className={`vista-navbar-outer ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="vista-navbar-container">
        <div className="vista-navbar__left">
          <VistaWordmark onClick={(e) => handleNavigate('home', '#home', e)} />
        </div>

        <div className="vista-navbar__center">
          <DesktopNavigation
            links={NAVIGATION_DATA.links}
            activeLink={activeLink}
            onNavigate={handleNavigate}
          />
        </div>

        <div className="vista-navbar__right">
          <a
            href={NAVIGATION_DATA.cta.href}
            className="vista-cta-button desktop-cta"
            onClick={(e) => handleNavigate('contact', NAVIGATION_DATA.cta.href, e)}
          >
            <span>{NAVIGATION_DATA.cta.label}</span>
            <ArrowUpRight size={15} className="vista-cta-button__icon" aria-hidden="true" />
          </a>

          <button
            type="button"
            className="mobile-hamburger-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open mobile navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <Menu size={21} aria-hidden="true" />
          </button>
        </div>
      </div>

      <MobileNavigation
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        links={NAVIGATION_DATA.links}
        cta={NAVIGATION_DATA.cta}
        activeLink={activeLink}
        onNavigate={handleNavigate}
      />
    </header>
  )
}
