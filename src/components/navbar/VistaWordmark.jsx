import React from 'react'
import vistaLogo from '../../assets/vista-logo.jpg'

/**
 * Vista Technologies Header Brand Lockup:
 * Official VT emblem badge + VISTA TECHNOLOGIES wordmark.
 */
export default function VistaWordmark({ className = '', onClick }) {
  return (
    <a
      href="#home"
      className={`vista-wordmark ${className}`}
      onClick={(e) => {
        if (onClick) onClick(e)
      }}
      aria-label="Vista Technologies Home"
    >
      <span className="vista-wordmark__badge" aria-hidden="true">
        <img src={vistaLogo} alt="" className="vista-wordmark__img" />
      </span>
      <span className="vista-wordmark__text" aria-hidden="true">
        <span className="vista-wordmark__brand">VISTA</span>
        <span className="vista-wordmark__sub">TECHNOLOGIES</span>
      </span>
      <span className="sr-only">Vista Technologies</span>
    </a>
  )
}
