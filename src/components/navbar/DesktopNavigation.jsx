import React from 'react'
import { motion } from 'motion/react'

export default function DesktopNavigation({ links, activeLink, onNavigate }) {
  return (
    <nav className="desktop-nav" aria-label="Main Navigation">
      <ul className="desktop-nav__list">
        {links.map((link) => {
          const isActive = activeLink === link.id

          return (
            <li key={link.id} className="desktop-nav__item">
              <a
                href={link.href}
                className={`nav-link ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => onNavigate(link.id, link.href, e)}
              >
                <span className="nav-link__text">{link.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-indicator"
                    className="nav-link__active-bar"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    aria-hidden="true"
                  />
                )}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
