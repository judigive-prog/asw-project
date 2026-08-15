import { NavLink, Outlet } from 'react-router-dom'
import './SettingsPages.css'

const PROJECT_LINKS = [
  { to: '/settings/statuses', label: 'Statuses' },
  { to: '/settings/priorities', label: 'Priorities' },
  { to: '/settings/types', label: 'Types' },
  { to: '/settings/severities', label: 'Severities' },
  { to: '/settings/tags', label: 'Tags' },
  { to: '/settings/due-dates', label: 'Due Dates' },
]

export default function SettingsLayout() {
  return (
    <div className="settings-layout">
      <aside className="settings-sidebar" aria-label="Project settings">
        <h3>Settings</h3>
        <div className="settings-group">
          <p className="settings-group-title">Project</p>
          {PROJECT_LINKS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `settings-nav-link${isActive ? ' settings-nav-link--active' : ''}`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
      </aside>
      <main className="settings-content">
        <Outlet />
      </main>
    </div>
  )
}
