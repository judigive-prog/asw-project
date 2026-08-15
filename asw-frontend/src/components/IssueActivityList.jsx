import { useCallback, useEffect, useState } from 'react'
import UserAvatar from './UserAvatar.jsx'
import { fetchIssueActivities } from '../lib/issueApi.js'
import './IssueActivityList.css'

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function IssueActivityList({ issueId, apiKey }) {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadActivities = useCallback(async () => {
    if (!apiKey || !issueId) {
      setLoading(false)
      return
    }

    try {
      setError(null)
      const data = await fetchIssueActivities(apiKey, issueId)
      setActivities(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
      setActivities([])
    } finally {
      setLoading(false)
    }
  }, [apiKey, issueId])

  useEffect(() => {
    loadActivities()
  }, [loadActivities])

  if (loading) {
    return <div className="issue-activities-loading">Loading activities...</div>
  }

  if (error) {
    return <div className="issue-activities-error">Error: {error}</div>
  }

  if (!activities.length) {
    return (
      <div className="issue-activities-empty">
        <p>No activities yet for this issue.</p>
      </div>
    )
  }

  return (
    <div className="issue-activities-container">
      <ul className="issue-activities-list">
        {activities.map((activity) => (
          <li key={activity.id} className="issue-activity-item">
            <div className="issue-activity-user">
              {activity.user ? (
                <UserAvatar
                  user={activity.user}
                  size={32}
                  showName={true}
                  compact={false}
                  linkToProfile={false}
                />
              ) : (
                <span className="issue-activity-user-deleted">User (deleted)</span>
              )}
            </div>
            <div className="issue-activity-content">
              <p className="issue-activity-action">{activity.action}</p>
              <time className="issue-activity-timestamp" dateTime={activity.created_at}>
                {formatDateTime(activity.created_at)}
              </time>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
