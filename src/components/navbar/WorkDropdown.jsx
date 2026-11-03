import React from 'react'
import { Briefcase, BookOpen, ArrowUpRight } from 'lucide-react'

const WORK_ICON_MAP = {
  Briefcase,
  BookOpen,
}

export default function WorkDropdown({ items, isOpen, onClose }) {
  if (!isOpen) return null

  return (
    <div
      className="vista-dropdown vista-dropdown--work"
      role="menu"
      aria-label="Work Menu"
      tabIndex={-1}
    >
      <div className="vista-dropdown__header">
        <span className="vista-dropdown__header-tag">SELECTED WORK</span>
      </div>
      <div className="vista-dropdown__list">
        {items.map((item) => {
          const Icon = WORK_ICON_MAP[item.icon] || Briefcase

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

