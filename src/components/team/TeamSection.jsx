import React from 'react'
import { motion } from 'motion/react'
import { ABOUT_CONTENT } from '../../data/aboutData'
import TeamMemberCard from './TeamMemberCard'
import './TeamSection.css'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]

export default function TeamSection() {
  const { team } = ABOUT_CONTENT

  return (
    <section
      id="minds"
      className="team-section"
      aria-labelledby="team-heading"
    >
      <div className="vista-container">
        <motion.div
          className="team-header"
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
        >
          <div className="team-header__left">
            <span className="vista-eyebrow">OUR TEAM</span>
            <h2 id="team-heading" className="vista-section-title team-heading">
              The Minds <span className="vista-text-orange">Behind Vista</span>
            </h2>
          </div>

          <div className="team-header__right">
            <p className="team-tagline">{team.tagline}</p>
            <p className="team-intro">{team.intro}</p>
          </div>
        </motion.div>

        <div className="team-grid" role="list" aria-label="Vista Technologies team members">
          {team.members.map((member, index) => (
            <TeamMemberCard key={member.id} member={member} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
