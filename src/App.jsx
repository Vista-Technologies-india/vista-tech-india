import React from 'react'
import Navbar from './components/navbar/Navbar'
import './App.css'

export default function App() {
  return (
    <div className="vista-app">
      {/* 
        Official Vista Technologies Navigation Bar
        Modular, responsive, glassmorphic with architectural wordmark
      */}
      <Navbar />

      {/* 
        Preview Canvas:
        Minimal, clean viewport content to test floating navbar spacing,
        backdrop blur transparency, and scrolling behavior without building
        the full hero or website sections ahead of schedule.
      */}
      <main className="preview-viewport">
        <div className="preview-container">
          <div className="preview-status-pill">
            <span className="preview-status-dot" />
            <span>Navigation System Phase · Vista Technologies</span>
          </div>

          <h1 className="preview-headline">
            Editorial Precision &amp; Glassmorphism
          </h1>

          <p className="preview-subheadline">
            Fixed floating navbar with two-line architectural wordmark, left-to-right underline reveal,
            6-category Services mega menu, Work dropdown, and accessible mobile drawer.
          </p>

          <div className="preview-grid-specs">
            <div className="spec-card">
              <span className="spec-card__label">Brand Wordmark</span>
              <p className="spec-card__val">Two-line tracked typography in Brand Blue &amp; Near-Black.</p>
            </div>
            <div className="spec-card">
              <span className="spec-card__label">Surface &amp; Blur</span>
              <p className="spec-card__val">Translucent white background with 16px backdrop blur.</p>
            </div>
            <div className="spec-card">
              <span className="spec-card__label">Interactions</span>
              <p className="spec-card__val">Left-to-right underline wipe &amp; keyboard accessible menus.</p>
            </div>
          </div>
        </div>

        {/* Scroll demonstration area to verify glassmorphic backdrop-filter against scrolling content */}
        <div className="preview-scroll-canvas" aria-hidden="true">
          <div className="preview-scroll-box">
            <span>Scroll up and down to observe floating glassmorphism and subtle elevation change.</span>
          </div>
        </div>
      </main>
    </div>
  )
}
