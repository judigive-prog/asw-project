import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useUser } from '../context/UserContext.jsx'
import { fetchUserProfile, patchUserProfile } from '../lib/profileApi.js'
import './ProfilePages.css'

const BIO_MAX = 210

export default function EditProfile() {
  const navigate = useNavigate()
  const { activeUser, apiUserId } = useUser()
  const [bio, setBio] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!activeUser?.apiKey || apiUserId == null) {
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const p = await fetchUserProfile(activeUser.apiKey, apiUserId)
        if (!cancelled) setBio(typeof p.bio === 'string' ? p.bio : '')
      } catch (e) {
        if (!cancelled) setError(String(e.message || e))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [activeUser?.apiKey, apiUserId])

  async function onSubmit(e) {
    e.preventDefault()
    if (apiUserId == null || !activeUser?.apiKey) return
    setSaving(true)
    setError(null)
    try {
      await patchUserProfile(activeUser.apiKey, apiUserId, {
        bio,
        avatarFile: avatarFile || undefined,
      })
      navigate(`/users/${apiUserId}`, { replace: true })
    } catch (err) {
      setError(String(err.message || err))
    } finally {
      setSaving(false)
    }
  }

  if (apiUserId == null && !loading) {
    return (
      <div className="profile-page">
        <div className="profile-page-header">
          <h1>Edit profile</h1>
          <Link to="/issues" className="profile-back">
            ← Back
          </Link>
        </div>
        <p className="profile-error-msg" role="alert">
          Could not link your account to the API (check the API key and that the username matches
          the server).
        </p>
      </div>
    )
  }

  return (
    <div className="profile-page">
      <div className="profile-page-header">
        <h1>Edit profile</h1>
        <Link to={apiUserId != null ? `/users/${apiUserId}` : '/issues'} className="profile-back">
          ← Cancel
        </Link>
      </div>

      {loading && <p className="profile-status-msg">Loading…</p>}
      {error && (
        <p className="profile-error-msg" role="alert">
          {error}
        </p>
      )}

      {!loading && apiUserId != null && (
        <section className="profile-card">
          <form className="profile-form" onSubmit={onSubmit}>
            <label htmlFor="profile-bio">Bio</label>
            <textarea
              id="profile-bio"
              name="bio"
              maxLength={BIO_MAX}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a short bio…"
            />
            <p className="profile-form-hint">
              Maximum {BIO_MAX} characters ({bio.length}/{BIO_MAX}).
            </p>

            <label htmlFor="profile-avatar">Profile picture (optional)</label>
            <input
              id="profile-avatar"
              name="avatar"
              type="file"
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
            />
            <p className="profile-form-hint">
              If you choose a new file, it will replace your current avatar. You can only edit your
              own profile.
            </p>

            <div className="profile-form-actions">
              <button type="submit" className="btn-profile-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <Link to={`/users/${apiUserId}`} className="btn-profile-secondary">
                Discard
              </Link>
            </div>
          </form>
        </section>
      )}
    </div>
  )
}
