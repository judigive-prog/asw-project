import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useUser } from '../context/UserContext.jsx'
import { resolveMediaUrl } from '../lib/mediaUrl.js'
import { fetchUserProfile } from '../lib/profileApi.js'
import OpenAssignedIssuesTab from '../components/OpenAssignedIssuesTab.jsx'
import WatchedIssuesTab from '../components/WatchedIssuesTab.jsx'
import './ProfilePages.css'

export default function UserProfile() {
  const { userId: userIdParam } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { activeUser, apiUserId } = useUser()
  const userId = useMemo(() => {
    const n = Number(userIdParam)
    return Number.isFinite(n) ? n : NaN
  }, [userIdParam])

  const isOwn = apiUserId != null && userId === apiUserId

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Get active tab from query params
  const activeTab = useMemo(() => {
    const tab = searchParams.get('tab') || 'assigned'
    // If not own profile, only allow 'assigned' tab
    if (!isOwn && tab !== 'assigned') {
      return 'assigned'
    }
    return tab
  }, [searchParams, isOwn])

  useEffect(() => {
    if (!activeUser?.apiKey || Number.isNaN(userId)) {
      setLoading(false)
      setError(Number.isNaN(userId) ? 'Invalid user id.' : null)
      return
    }

    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const p = await fetchUserProfile(activeUser.apiKey, userId)
        if (!cancelled) setProfile(p)
      } catch (e) {
        if (!cancelled) {
          setProfile(null)
          setError(String(e.message || e))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [activeUser?.apiKey, userId])

  const [imgFailed, setImgFailed] = useState(false)
  const rawAvatar = profile?.avatar
  const avatarSrc = rawAvatar ? resolveMediaUrl(rawAvatar) : null
  const showAvatar = Boolean(avatarSrc && !imgFailed)

  const initials = (profile?.display_name || profile?.username || '?')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="profile-page">
      <div className="profile-page-header">
        <h1>Profile</h1>
        <Link to="/issues" className="profile-back">
          ← Back to issues
        </Link>
      </div>

      {loading && <p className="profile-status-msg">Loading…</p>}
      {error && (
        <p className="profile-error-msg" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && profile && (
        <section className="profile-card">
          <div className="profile-hero">
            <div className="profile-avatar-wrap">
              {showAvatar ? (
                <img
                  className="profile-avatar-img"
                  src={avatarSrc}
                  alt=""
                  width={96}
                  height={96}
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="profile-avatar-initials" aria-hidden>
                  {initials}
                </div>
              )}
            </div>
            <div className="profile-meta">
              <h2>{profile.display_name || profile.username}</h2>
              <p className="profile-username">@{profile.username}</p>
              {profile.email ? <p className="profile-email">{profile.email}</p> : null}
              {(profile.first_name || profile.last_name) && (
                <p className="profile-email">
                  {[profile.first_name, profile.last_name].filter(Boolean).join(' ')}
                </p>
              )}
              {profile.bio ? (
                <p className="profile-bio">{profile.bio}</p>
              ) : (
                <p className="profile-bio profile-bio-empty">No bio yet.</p>
              )}
              {isOwn && (
                <div className="profile-actions" style={{ marginTop: 20 }}>
                  <Link to="/profile/edit" className="btn-profile-primary">
                    Edit profile
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Profile Tabs */}
          <section className="profile-tabs-section">
            <nav className="profile-tabs" role="tablist" aria-label="Profile activity">
              <button
                onClick={() => setSearchParams({ tab: 'assigned' })}
                className={`profile-tab${activeTab === 'assigned' ? ' profile-tab-active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'assigned'}
                aria-controls="profile-panel-assigned"
                id="profile-tab-assigned"
              >
                <svg
                  className="profile-tab-svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
                </svg>
                Open Assigned Issues
              </button>
              {isOwn && (
                <button
                  onClick={() => setSearchParams({ tab: 'watched' })}
                  className={`profile-tab${activeTab === 'watched' ? ' profile-tab-active' : ''}`}
                  role="tab"
                  aria-selected={activeTab === 'watched'}
                  aria-controls="profile-panel-watched"
                  id="profile-tab-watched"
                >
                  <svg
                    className="profile-tab-svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  Watched Issues
                </button>
              )}
            </nav>
            <div className="profile-tab-panel">
              {activeTab === 'assigned' && (
                <div id="profile-panel-assigned" className="profile-tab-panel-content is-active" role="tabpanel" aria-labelledby="profile-tab-assigned">
                  <OpenAssignedIssuesTab userId={userId} apiKey={activeUser?.apiKey} isOwnProfile={isOwn} />
                </div>
              )}
              {activeTab === 'watched' && isOwn && (
                <div id="profile-panel-watched" className="profile-tab-panel-content is-active" role="tabpanel" aria-labelledby="profile-tab-watched">
                  <WatchedIssuesTab userId={userId} apiKey={activeUser?.apiKey} isOwnProfile={isOwn} />
                </div>
              )}
            </div>
          </section>
        </section>
      )}
    </div>
  )
}
