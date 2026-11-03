import React from 'react'
import {
  Globe,
  Palette,
  TrendingUp,
  Cpu,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react'

const ICON_MAP = {
  Globe,
  Palette,
  TrendingUp,
  Cpu,
  ShieldCheck,
  Sparkles,
}

export default function ServicesDropdown({ items, isOpen, onClose }) {
  if (!isOpen) return null

  return (
    <div
      className="vista-dropdown vista-dropdown--services"
      role="menu"
      aria-label="Services Menu"
      tabIndex={-1}
    >
      <div className="vista-dropdown__header">
        <span className="vista-dropdown__header-tag">CAPABILITIES &amp; EXPERTISE</span>
      </div>
      <div className="vista-dropdown__grid">
        {items.map((item) => {
          const Icon = ICON_MAP[item.icon] || Globe

          return (
            <a
              key={item.id}
              href={item.href}
              className="vista-dropdown-item"
              role="menuitem"
              onClick={onClose}
            >
              <div className="vista-dropdown-item__icon-wrap">
                <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="vista-dropdown-item__content">
                <div className="vista-dropdown-item__heading">
                  <span className="vista-dropdown-item__title">{item.title}</span>
                  <ArrowUpRight
                    size={13}
                    className="vista-dropdown-item__arrow"
                    aria-hidden="true"
                  />
                </div>
                <p className="vista-dropdown-item__desc">{item.description}</p>
              </div>
            </a>
          )
        })}
      </div>
    </div>
  )
}

