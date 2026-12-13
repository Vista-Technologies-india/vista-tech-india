import React, { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  LogOut,
  Menu,
  X,
  ArrowLeftRight,
  ExternalLink,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import vistaLogo from '../../assets/vista-logo.jpg'
import { useAuth } from '../../context/useAuth'
import { getDisplayName } from '../../lib/authService'
import './DashboardLayout.css'

export default function DashboardLayout({
  roleLabel,
  heading,
  subheading,
  navItems,
  activeNavId,
  onSelectNav,
  children,
}) {
  const { user, profile, roles, signOut, selectRole } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const [logoutError, setLogoutError] = useState('')
  const menuRef = useRef(null)
  const closeRef = useRef(null)

  function closeSidebar() {
    setSidebarOpen(false)
    if (window.matchMedia('(max-width: 900px)').matches) {
      requestAnimationFrame(() => menuRef.current?.focus())
    }
  }

  useEffect(() => {
    if (!sidebarOpen) return undefined
    const mobile = window.matchMedia('(max-width: 900px)')
    const closeOnDesktop = ({ matches }) => { if (!matches) setSidebarOpen(false) }
    mobile.addEventListener('change', closeOnDesktop)
    return () => mobile.removeEventListener('change', closeOnDesktop)
  }, [sidebarOpen])

  const displayName = getDisplayName(profile, user)
  const hasMultipleRoles = roles.length > 1
  const otherRole = roles.find((r) => r !== roleLabel.toLowerCase())

  const handleLogout = async () => {
    setSigningOut(true)
    setLogoutError('')
    const { error } = await signOut().catch(() => ({ error: true }))
    if (error) {
      setLogoutError('Unable to sign out. Please try again.')
      setSigningOut(false)
      return
    }
    navigate(roleLabel === 'Admin' ? '/login' : '/team-login', { replace: true })
  }

  const handleSwitchRole = () => {
    if (!otherRole) return
    selectRole(otherRole)
    navigate(otherRole === 'admin' ? '/dashboard' : '/team/editor')
  }

  return (
    <div className="dash-shell">
      {sidebarOpen && (
        <div
          className="dash-backdrop"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        className={`dash-sidebar ${sidebarOpen ? 'is-open' : ''}`}
        id="dashboard-sidebar"
        aria-label={`${roleLabel} Navigation`}
        onKeyDown={(event) => {
          if (sidebarOpen && event.key === 'Escape') closeSidebar()
        }}
      >
        <div className="dash-sidebar__top">
          <Link to="/" className="dash-brand" aria-label="Vista Technologies Home">
            <span className="dash-brand__badge" aria-hidden="true">
              <img src={vistaLogo} alt="" className="dash-brand__img" />
            </span>
            <span className="dash-brand__text">
              <span className="dash-brand__vista">VISTA</span>
              <span className="dash-brand__tech">TECHNOLOGIES</span>
            </span>
          </Link>

          <button
            type="button"
            ref={closeRef}
            className="dash-sidebar__close"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="dash-role-pill">
          {roleLabel === 'Admin' ? (
            <ShieldCheck size={15} aria-hidden="true" />
          ) : (
            <UserCheck size={15} aria-hidden="true" />
          )}
          <span>{roleLabel} Workspace</span>
        </div>

        <nav className="dash-nav">
          <ul className="dash-nav__list">
            {navItems.map((item) => {
              const Icon = item.icon
              const isSelected = activeNavId === item.id
              const itemContent = (
                <>
                  <Icon size={17} aria-hidden="true" />
                  <span className="dash-nav__label">{item.label}</span>
                </>
              )

              if (item.to) {
                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.to}
                      end
                      className={({ isActive }) => 'dash-nav__btn' + (isActive ? ' is-active' : '')}
                      onClick={closeSidebar}
                    >
                      {itemContent}
                    </NavLink>
                  </li>
                )
              }

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`dash-nav__btn ${isSelected ? 'is-active' : ''} ${
                      item.upcoming ? 'is-upcoming' : ''
                    }`}
                    onClick={() => {
                      onSelectNav?.(item.id)
                      setSidebarOpen(false)
                    }}
                  >
                    {itemContent}
                    {item.upcoming && (
                      <span className="dash-nav__tag">Planned</span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="dash-sidebar__footer">
          {hasMultipleRoles && otherRole && (
            <button
              type="button"
              className="dash-footer-btn"
              onClick={handleSwitchRole}
            >
              <ArrowLeftRight size={15} aria-hidden="true" />
              <span>Switch to {otherRole === 'admin' ? 'Admin' : 'Editor'}</span>
            </button>
          )}

          <Link to="/" className="dash-footer-btn">
            <ExternalLink size={15} aria-hidden="true" />
            <span>Public Website</span>
          </Link>

          <button
            type="button"
            className="dash-footer-btn dash-footer-btn--logout"
            onClick={handleLogout}
            disabled={signingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>{signingOut ? 'Signing Out...' : 'Logout'}</span>
          </button>
          {logoutError && <p className="dash-logout-error" role="alert">{logoutError}</p>}
        </div>
      </aside>

      <div className="dash-main-wrap" inert={sidebarOpen}>
        <header className="dash-topbar">
          <div className="dash-topbar__left">
            <button
              type="button"
              className="dash-menu-btn"
              ref={menuRef}
              onClick={() => {
                setSidebarOpen(true)
                requestAnimationFrame(() => closeRef.current?.focus())
              }}
              aria-controls="dashboard-sidebar"
              aria-expanded={sidebarOpen}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="dash-topbar__titles">
              <h1 className="dash-topbar__heading">{heading}</h1>
              {subheading && <p className="dash-topbar__sub">{subheading}</p>}
            </div>
          </div>

          <div className="dash-topbar__user">
            <div className="dash-user-chip">
              <span className="dash-user-chip__dot" aria-hidden="true" />
              <span className="dash-user-chip__name">{displayName}</span>
            </div>
          </div>
        </header>

        <main className="dash-content">{children}</main>
      </div>
    </div>
  )
}
