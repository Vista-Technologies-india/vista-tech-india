import React, { useState, useRef, useEffect, useCallback } from 'react'
import { ChevronDown } from 'lucide-react'
import ServicesDropdown from './ServicesDropdown'
import WorkDropdown from './WorkDropdown'

export default function DesktopNavigation({
  links,
  services,
  work,
  activeLink,
  onNavigate,
}) {
  const [activeDropdown, setActiveDropdown] = useState(null)
  const navRef = useRef(null)
  const closeTimeoutRef = useRef(null)
  const triggerRefs = useRef({})

  const handleMouseEnter = (dropdownType) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
    setActiveDropdown(dropdownType)
  }

  const handleMouseLeave = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
    }
    closeTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null)
    }, 180)
  }

  const handleToggleClick = (e, dropdownType) => {
    e.preventDefault()
    e.stopPropagation()
    setActiveDropdown((prev) => (prev === dropdownType ? null : dropdownType))
  }

  const closeDropdown = useCallback((refocusType = null) => {
    setActiveDropdown(null)
    if (refocusType && triggerRefs.current[refocusType]) {
      triggerRefs.current[refocusType].focus()
    }
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setActiveDropdown(null)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && activeDropdown) {
        closeDropdown(activeDropdown)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current)
      }
    }
  }, [activeDropdown, closeDropdown])

  return (
    <nav className="desktop-nav" ref={navRef} aria-label="Main Navigation">
      <ul className="desktop-nav__list">
        {links.map((link) => {
          const isActive = activeLink === link.id
          const isDropdownOpen = activeDropdown === link.dropdownType

          if (link.hasDropdown) {
            return (
              <li
                key={link.id}
                className="desktop-nav__item has-dropdown"
                onMouseEnter={() => handleMouseEnter(link.dropdownType)}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  ref={(el) => {
                    triggerRefs.current[link.dropdownType] = el
                  }}
                  className={`nav-link ${isActive ? 'active' : ''} ${
                    isDropdownOpen ? 'open' : ''
                  }`}
                  onClick={(e) => handleToggleClick(e, link.dropdownType)}
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="true"
                  aria-label={`${link.label} navigation menu`}
                >
                  <span className="nav-link__text">{link.label}</span>
                  <ChevronDown
                    size={14}
                    className={`nav-link__chevron ${isDropdownOpen ? 'rotated' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {link.dropdownType === 'services' && (
                  <ServicesDropdown
                    items={services}
                    isOpen={isDropdownOpen}
                    onClose={() => closeDropdown(link.dropdownType)}
                  />
                )}

                {link.dropdownType === 'work' && (
                  <WorkDropdown
                    items={work}
                    isOpen={isDropdownOpen}
                    onClose={() => closeDropdown(link.dropdownType)}
                  />
                )}
              </li>
            )
          }

          return (
            <li key={link.id} className="desktop-nav__item">
              <a
                href={link.href}
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onNavigate?.(link.id)
                  closeDropdown()
                }}
              >
                <span className="nav-link__text">{link.label}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

