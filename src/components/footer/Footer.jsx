import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import vistaLogo from '../../assets/vista-logo.jpg'
import { FOOTER_DATA } from '../../data/footerData'
import './Footer.css'

export default function Footer({ companyDescription = FOOTER_DATA.brand.description, services }) {
  const serviceLinks = services
    ? services.map(({ id, title }) => ({ id, label: title, href: '#services' }))
    : FOOTER_DATA.services
  const handleScrollLink = (e, href) => {
    if (href === '#home') {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (href && href.startsWith('#') && href.length > 1) {
      const target = document.getElementById(href.slice(1))
      if (target) {
        e.preventDefault()
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }

  return (
    <footer className="vista-footer" aria-label="Vista Technologies Footer">
      <div className="vista-footer__top-bar" aria-hidden="true" />

      <div className="vista-container vista-footer__container">
        <div className="vista-footer__grid">
          {/* Brand Identity with Official VT Logo */}
          <div className="vista-footer__brand-col">
            <a
              href="#home"
              className="vista-footer__brand-link"
              onClick={(e) => handleScrollLink(e, '#home')}
              aria-label="Back to top — Vista Technologies"
            >
              <span className="vista-footer__logo-frame">
                <img
                  src={vistaLogo}
                  alt="Vista Technologies Official Logo"
                  className="vista-footer__logo-img"
                />
              </span>
              <span className="vista-footer__wordmark">
                <span className="vista-footer__wordmark-title">{FOOTER_DATA.brand.title}</span>
                <span className="vista-footer__wordmark-sub">{FOOTER_DATA.brand.subtitle}</span>
              </span>
            </a>

            <p className="vista-footer__desc">{companyDescription}</p>
          </div>

          {/* Navigation Links */}
          <nav className="vista-footer__col" aria-label="Footer Navigation">
            <span className="vista-footer__col-label">NAVIGATION</span>
            <ul className="vista-footer__list">
              {FOOTER_DATA.navigation.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    className="vista-footer__link"
                    onClick={(e) => handleScrollLink(e, item.href)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Services Links */}
          <div className="vista-footer__col">
            <span className="vista-footer__col-label">SERVICES</span>
            {serviceLinks.length === 0 && (
              <a className="vista-footer__link" href="#contact">Ask about our services</a>
            )}
            <ul className="vista-footer__list">
              {serviceLinks.map((srv) => (
                <li key={srv.id}>
                  <a
                    href={srv.href}
                    className="vista-footer__link"
                    onClick={(e) => handleScrollLink(e, srv.href)}
                  >
                    {srv.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Verified Contact Details & Social Channels */}
          <div className="vista-footer__col">
            <span className="vista-footer__col-label">CONTACT &amp; CHANNELS</span>
            <dl className="vista-footer__contact-list">
              {FOOTER_DATA.contactDetails.map((item) => (
                <div key={item.id} className="vista-footer__contact-item">
                  <dt>{item.label}</dt>
                  <dd>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="vista-footer__inline-link"
                        onClick={(e) => handleScrollLink(e, item.href)}
                      >
                        <span>{item.value}</span>
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </a>
                    ) : (
                      item.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="vista-footer__socials">
              {FOOTER_DATA.socials.map((social) =>
                social.href ? (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="vista-footer__social-pill"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                ) : (
                  <span
                    key={social.id}
                    className="vista-footer__social-pill is-pending"
                    title={`${social.label} URL can be added in src/data/footerData.js`}
                  >
                    {social.label}
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        {/* Bottom Legal & Internal Portal Link */}
        <div className="vista-footer__bottom">
          <p className="vista-footer__copyright">{FOOTER_DATA.copyright}</p>
          <Link to="/team-login" className="vista-footer__team-link">
            <span>Team Login</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </footer>
  )
}
