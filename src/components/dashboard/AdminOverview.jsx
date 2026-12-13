
import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { getDisplayName } from '../../lib/authService'
import { getOverview } from '../../lib/crmService'
import { crmDate } from '../../lib/crmFormat'
import { LoadStatus, StatusBadge } from './CrmUI'
import { useCrmQuery } from './useCrm'

const metrics = [
  { label: 'New enquiries', path: 'enquiries?status=new' },
  { label: 'Active projects', path: 'projects?status=active' },
  { label: 'Pending submissions', path: 'submissions?status=pending' },
  { label: 'Team members', path: 'team' },
]
const sections = [
  { title: 'Recent enquiries', path: 'enquiries', empty: 'No enquiries yet.' },
  { title: 'Recent projects', path: 'projects', empty: 'No projects yet.' },
  { title: 'Pending reviews', path: 'submissions', empty: 'No submissions waiting for review.' },
]

export default function AdminOverview() {
  const { profile, user } = useAuth()
  const query = useCrmQuery(getOverview)

  return (
    <div className="dash-overview">
      <section className="dash-welcome" aria-labelledby="dash-welcome-heading">
        <div>
          <h2 id="dash-welcome-heading">Welcome, {getDisplayName(profile, user)}</h2>
          <p>Track new leads, project delivery, and reviews.</p>
        </div>
        <Link className="dash-action" to="/dashboard/enquiries">
          Open enquiries <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <LoadStatus query={query}>
        {query.data && (
          <>
            <section className="dash-stats-strip" aria-label="Workspace summary">
              {metrics.map(({ label, path }, index) => (
                <Link className="dash-stat-box crm-stat-link" to={'/dashboard/' + path} key={path}>
                  <span className="dash-stat-box__label">{label}</span>
                  <span className="dash-stat-box__value">{query.data.metrics[index] ?? '—'}</span>
                </Link>
              ))}
            </section>
            <div className="crm-overview-grid">
              {sections.map(({ title, path, empty }, index) => (
                <section className="dash-card" key={path}>
                  <h2 className="dash-card__title">{title}</h2>
                  {query.data.recent[index].length === 0
                    ? <p className="dash-card__desc">{empty}</p>
                    : <ul className="crm-recent-list">
                        {query.data.recent[index].map((row) => (
                          <li key={row.id}>
                            <div>
                              <Link to={'/dashboard/' + path + '?id=' + row.id}>{row.title || row.name}</Link>
                              <small>{crmDate(row.updated_at || row.created_at)}</small>
                            </div>
                            <StatusBadge status={row.status} />
                          </li>
                        ))}
                      </ul>}
                </section>
              ))}
            </div>
          </>
        )}
      </LoadStatus>
    </div>
  )
}
