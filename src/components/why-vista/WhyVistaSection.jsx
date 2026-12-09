import React from 'react'
import { motion } from 'motion/react'
import {
  Target,
  Layers,
  Wrench,
  Lightbulb,
  MessageSquare,
  Briefcase,
} from 'lucide-react'
import { WHY_VISTA_CONTENT } from '../../data/whyVistaData'
import './WhyVistaSection.css'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]

const ICON_MAP = {
  Target,
  Layers,
  Wrench,
  Lightbulb,
  MessageSquare,
  Briefcase,
}

export default function WhyVistaSection() {
  return (
    <section
      id="why-vista"
      className="why-section"
      aria-labelledby="why-vista-heading"
    >
      <div className="vista-container">
        <motion.div
          className="why-header"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
        >
          <div className="why-header__left">
            <span className="vista-eyebrow">{WHY_VISTA_CONTENT.eyebrow}</span>
            <h2 id="why-vista-heading" className="vista-section-title why-heading">
              Why Businesses <span className="vista-text-orange">Partner With Vista</span>
            </h2>
          </div>

          <div className="why-header__right">
            <p className="why-statement">{WHY_VISTA_CONTENT.statement}</p>
            <p className="why-supporting">{WHY_VISTA_CONTENT.supporting}</p>
          </div>
        </motion.div>

        <div className="why-pillars-grid">
          {WHY_VISTA_CONTENT.pillars.map((pillar, index) => {
            const Icon = ICON_MAP[pillar.icon] || Target

            return (
              <motion.article
                key={pillar.id}
                className="why-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{
                  duration: 0.56,
                  delay: index * 0.06,
                  ease: EDITORIAL_EASE,
                }}
              >
                <div className="why-card__top">
                  <span className="why-card__icon-box">
                    <Icon size={20} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="why-card__index">{pillar.index}</span>
                </div>

                <div className="why-card__body">
                  <h3 className="why-card__title">{pillar.title}</h3>
                  <p className="why-card__desc">{pillar.description}</p>
                </div>

                <span className="why-card__bar" aria-hidden="true" />
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
