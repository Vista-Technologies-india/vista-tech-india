import React, { useState, useEffect } from 'react'
import { Menu, ArrowUpRight } from 'lucide-react'
import VistaWordmark from './VistaWordmark'
import DesktopNavigation from './DesktopNavigation'
import MobileNavigation from './MobileNavigation'
import { NAVIGATION_DATA } from '../../data/navigation'
import './Navbar.css'

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeLink, setActiveLink] = useState('home')

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header className={`vista-navbar-outer ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="vista-navbar-container">
        {/* Left: Vista Brand Wordmark */}
        <div className="vista-navbar__left">
          <VistaWordmark onClick={() => setActiveLink('home')} />
        </div>

        {/* Center: Desktop Navigation Links & Dropdowns */}
        <div className="vista-navbar__center">
          <DesktopNavigation
            links={NAVIGATION_DATA.links}
            services={NAVIGATION_DATA.services}
            work={NAVIGATION_DATA.work}
            activeLink={activeLink}
            onNavigate={(id) => setActiveLink(id)}
          />
        </div>

        {/* Right: "Let's Connect" CTA & Mobile Toggle */}
        <div className="vista-navbar__right">
          <a
            href={NAVIGATION_DATA.cta.href}
            className="vista-cta-button desktop-cta"
            onClick={() => setActiveLink('contact')}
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
            <Menu size={22} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      <MobileNavigation
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        links={NAVIGATION_DATA.links}
        services={NAVIGATION_DATA.services}
        work={NAVIGATION_DATA.work}
        cta={NAVIGATION_DATA.cta}
        activeLink={activeLink}
        onNavigate={(id) => setActiveLink(id)}
      />
    </header>
  )
}

