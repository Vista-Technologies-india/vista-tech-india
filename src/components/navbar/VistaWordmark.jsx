import React from 'react'

/**
 * Reusable Vista Technologies wordmark component.
 * Displays the architectural two-line brand mark:
 * Line 1: V I S T A (Brand Blue)
 * Line 2: T E C H N O L O G I E S (Near Black)
 */
export default function VistaWordmark({ className = '', onClick }) {
  return (
    <a
      href="#"
      className={`vista-wordmark ${className}`}
      onClick={(e) => {
        if (onClick) {
          onClick(e)
        }
      }}
      aria-label="Vista Technologies Home"
    >
      <span className="vista-wordmark__brand" aria-hidden="true">
        V I S T A
      </span>
      <span className="vista-wordmark__sub" aria-hidden="true">
        T E C H N O L O G I E S
      </span>
      <span className="sr-only">Vista Technologies</span>
    </a>
  )
}

