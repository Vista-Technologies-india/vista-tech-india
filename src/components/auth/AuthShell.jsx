import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import vistaLogo from '../../assets/vista-logo.jpg'
import './AuthPortal.css'

export default function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footerNote,
}) {
  return (
    <div className="auth-portal">
      <div className="auth-portal__grid-bg" aria-hidden="true" />

      <header className="auth-portal__topbar">
        <Link to="/" className="auth-brand-link" aria-label="Vista Technologies Public Website">
          <span className="auth-brand-link__badge" aria-hidden="true">
            <img src={vistaLogo} alt="" className="auth-brand-link__img" />
          </span>
          <span className="auth-brand-link__text" aria-hidden="true">
            <span className="auth-brand-link__vista">VISTA</span>
            <span className="auth-brand-link__tech">TECHNOLOGIES</span>
          </span>
        </Link>

        <Link to="/" className="auth-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Public Site</span>
        </Link>
      </header>

      <main className="auth-portal__main">
        <section className="auth-card" aria-labelledby="auth-card-title">
          <div className="auth-card__header">
            {eyebrow && <span className="auth-eyebrow">{eyebrow}</span>}
            <h1 id="auth-card-title" className="auth-card__title">
              {title}
            </h1>
            {subtitle && <p className="auth-card__subtitle">{subtitle}</p>}
          </div>

          <div className="auth-card__body">{children}</div>

          {footerNote && <div className="auth-card__footer">{footerNote}</div>}
        </section>
      </main>
    </div>
  )
}
