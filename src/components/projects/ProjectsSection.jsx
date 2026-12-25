import React from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, FolderClock, LayoutGrid, TrendingUp, Share2 } from 'lucide-react'
import './ProjectsSection.css'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]

const PORTFOLIO_SLOTS = [
  {
    id: 'slot-web',
    index: '01',
    status: 'PORTFOLIO SLOT · PLACEHOLDER',
    category: 'Website Development',
    title: 'Corporate Web Experience Showcase',
    summary:
      'Reserved case study slot for responsive corporate web architecture, navigation systems, and tailored landing experiences.',
    scopeTags: ['Responsive UI', 'Information Architecture', 'Frontend Engineering'],
    icon: LayoutGrid,
    featured: true,
  },
  {
    id: 'slot-seo',
    index: '02',
    status: 'PORTFOLIO SLOT · PLACEHOLDER',
    category: 'SEO & Digital Marketing',
    title: 'Organic Search & Campaign Framework',
    summary:
      'Reserved case study slot for technical SEO audits, on-page structuring, and digital marketing visibility documentation.',
    scopeTags: ['Technical SEO', 'Search Visibility', 'Campaign Structure'],
    icon: TrendingUp,
    featured: false,
  },
  {
    id: 'slot-social',
    index: '03',
    status: 'PORTFOLIO SLOT · PLACEHOLDER',
    category: 'Account & Page Management',
    title: 'Multi-Channel Brand Operations',
    summary:
      'Reserved case study slot for coordinated publishing, asset presentation, and digital page management across social platforms.',
    scopeTags: ['YouTube', 'Instagram', 'Facebook'],
    icon: Share2,
    featured: false,
  },
]

export default function ProjectsSection({ publishedProjects = [], loading = false }) {
  const hasPublishedWork = publishedProjects.length > 0
  const projects = hasPublishedWork ? publishedProjects.map((project, index) => ({
    ...project,
    index: String(index + 1).padStart(2, '0'),
    status: 'CASE STUDY',
    category: project.category || 'Web Development',
    scopeTags: [],
    icon: LayoutGrid,
    featured: index === 0,
  })) : PORTFOLIO_SLOTS
  return (
    <section
      id="projects"
      className="projects-section"
      aria-labelledby="projects-heading"
      aria-busy={loading}
    >
      <div className="vista-container">
        <motion.div
          className="projects-header"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
        >
          <div className="projects-header__left">
            <span className="vista-eyebrow">PROJECTS &amp; PORTFOLIO</span>
            <h2 id="projects-heading" className="vista-section-title projects-heading">
              Selected Digital <span className="vista-text-orange">Work</span>
            </h2>
          </div>

          <div className="projects-header__right">
            <div className="projects-notice-pill">
              <FolderClock size={16} aria-hidden="true" />
              <span>{hasPublishedWork ? 'PUBLISHED CASE STUDIES' : 'PORTFOLIO CURATION IN PROGRESS'}</span>
            </div>
            <p className="projects-intro">
              {hasPublishedWork
                ? 'Explore case studies from our recent work.'
                : 'Verified client case studies will appear here as our live publishing workflow opens. The structured blueprint slots below outline the work tracks we deliver.'}
            </p>
          </div>
        </motion.div>

        <div className="projects-grid">
          {projects.map((item, idx) => {
            const Icon = item.icon

            return (
              <motion.article
                key={item.id ?? item.index}
                className={`project-card ${item.featured ? 'project-card--featured' : ''}`}
                {...(item.live_website_url ? {
                  role: 'link', tabIndex: 0,
                  onClick: (event) => {
                    if (event.target.closest('a')) return
                    window.open(item.live_website_url, '_blank', 'noopener,noreferrer')
                  },
                  onKeyDown: (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      window.open(item.live_website_url, '_blank', 'noopener,noreferrer')
                    }
                  },
                } : {})}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{
                  duration: 0.58,
                  delay: idx * 0.08,
                  ease: EDITORIAL_EASE,
                }}
              >
                <div className="project-card__preview">
                  {item.cover_image_url ? (
                    <img className="project-card__cover" src={item.cover_image_url} alt={`${item.title} website preview`} />
                  ) : (
                    <div className="project-card__fallback" aria-hidden="true">
                      <LayoutGrid size={28} />
                      <span>Website preview coming soon</span>
                    </div>
                  )}
                  <div className="project-card__preview-top">
                    <span className="project-card__status">{item.status}</span>
                    <span className="project-card__index">{item.index}</span>
                  </div>

                </div>

                <div className="project-card__body">
                  <div className="project-card__meta">
                    <span className="project-card__icon">
                      <Icon size={17} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="project-card__category">{item.category}</span>
                  </div>

                  <h3 className="project-card__title">{item.title}</h3>
                  <p className="project-card__desc">{item.summary}</p>

                  <div className="project-card__tags">
                    {item.scopeTags.map((tag) => (
                      <span key={tag} className="project-card__tag">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="project-card__footer">
                    {item.live_website_url ? (
                      <a href={item.live_website_url} className="project-card__cta"
                        target="_blank" rel="noopener noreferrer">
                        <span>Explore Live Website</span>
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    ) : <span className="project-card__cta project-card__cta--muted">Live website unavailable</span>}
                  </div>
                </div>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
