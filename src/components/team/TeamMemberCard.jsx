import React from 'react'
import { motion } from 'motion/react'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]

function getInitials(fullName) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase())
    .slice(0, 3)
    .join('')
}

/**
 * Team member card with initial-based monogram medallion.
 * Intentionally avoids fabricated job titles, bios, or stock photos.
 */
export default function TeamMemberCard({ member, index }) {
  const initials = getInitials(member.name)

  return (
    <motion.article
      className="team-card"
      role="listitem"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.54,
        delay: index * 0.06,
        ease: EDITORIAL_EASE,
      }}
    >
      <div className="team-card__top">
        <div className="team-card__monogram" aria-hidden="true">
          <span>{initials}</span>
        </div>
        <span className="team-card__index">{member.id}</span>
      </div>

      <div className="team-card__body">
        <h3 className="team-card__name">{member.name}</h3>
        <span className="team-card__team-tag">Vista Technologies</span>
      </div>

      <span className="team-card__accent" aria-hidden="true" />
    </motion.article>
  )
}
