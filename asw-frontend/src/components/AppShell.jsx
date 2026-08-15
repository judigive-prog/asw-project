import { NavLink, Outlet } from 'react-router-dom'
import { useUser } from '../context/UserContext.jsx'
import './AppShell.css'

export default function AppShell() {
  const { activeUser, logout, apiUserId } = useUser()

  const initial =
    activeUser?.label
      ?.split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ?? '?'

  return (
    <div className="taiga-shell">
      <aside className="taiga-leftbar" aria-label="Main navigation">
        <NavLink
          to="/issues"
          className={({ isActive }) =>
            `taiga-leftbar-item${isActive ? ' taiga-leftbar-item-active' : ''}`
          }
          title="Issues"
        >
          <svg
            className="taiga-leftbar-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 6h12M8 12h12M8 18h12" />
            <circle cx="4" cy="6" r="1" />
            <circle cx="4" cy="12" r="1" />
            <circle cx="4" cy="18" r="1" />
          </svg>
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `taiga-leftbar-item${isActive ? ' taiga-leftbar-item-active' : ''}`
          }
          title="Settings"
        >
          <svg
            className="taiga-leftbar-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V22a2 2 0 1 1-4 0v-.08a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H2a2 2 0 1 1 0-4h.08a1.7 1.7 0 0 0 1.56-1.03 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01A1.7 1.7 0 0 0 10.04 2.08V2a2 2 0 1 1 4 0v.08a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.56 1.03H22a2 2 0 1 1 0 4h-.08A1.7 1.7 0 0 0 20.36 15z" />
          </svg>
        </NavLink>
        {apiUserId != null ? (
          <NavLink
            to={`/users/${apiUserId}`}
            className={({ isActive }) =>
              `taiga-leftbar-item${isActive ? ' taiga-leftbar-item-active' : ''}`
            }
            title="View profile"
          >
            <svg
              className="taiga-leftbar-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c1.6-3.6 4.2-5.3 8-5.3s6.4 1.7 8 5.3" />
            </svg>
          </NavLink>
        ) : (
          <span
            className="taiga-leftbar-item taiga-leftbar-item-disabled"
            title="Profile unavailable (check API key)"
          >
            <svg
              className="taiga-leftbar-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c1.6-3.6 4.2-5.3 8-5.3s6.4 1.7 8 5.3" />
            </svg>
          </span>
        )}
      </aside>

      <div className="taiga-shell-main">
        <div className="topbar topbar-list">
          <NavLink to="/issues" className="topbar-project-link">
            <span className="topbar-project-text">asw2526q2-it222</span>
          </NavLink>
          <div className="topbar-right-group">
            <details className="shell-user-menu">
              <summary className="shell-user-trigger">
                <span className="shell-avatar-fallback">{initial}</span>
                <span className="shell-user-name">{activeUser?.label}</span>
                <span className="shell-chevron" aria-hidden="true">
                  ▾
                </span>
              </summary>
              <div className="shell-user-dropdown">
                <p className="shell-dropdown-meta">@{activeUser?.username}</p>
                {apiUserId != null && (
                  <div className="shell-dropdown-links">
                    <NavLink to={`/users/${apiUserId}`} className="shell-dropdown-link">
                      View profile
                    </NavLink>
                    <NavLink to="/profile/edit" className="shell-dropdown-link">
                      Edit profile
                    </NavLink>
                  </div>
                )}
                <button type="button" className="shell-dropdown-btn" onClick={() => logout()}>
                  Switch user
                </button>
              </div>
            </details>
          </div>
        </div>
        <div className="taiga-list-body shell-outlet">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
