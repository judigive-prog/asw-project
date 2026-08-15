import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DEFAULT_AVATAR_URL } from '../config/avatar.js'
import { resolveMediaUrl } from '../lib/mediaUrl.js'
import './UserAvatar.css'

function initialsFrom(label) {
  return (label || '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function UserAvatar({
  user,
  size = 32,
  showName = true,
  compact = false,
  linkToProfile = false,
  className = '',
  shape = 'round',
  useDefaultImage = true,
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const raw = user?.avatar
  const resolved = raw ? resolveMediaUrl(raw) : null
  const src =
    resolved || (user && useDefaultImage ? DEFAULT_AVATAR_URL : null)

  useEffect(() => {
    setImgFailed(false)
  }, [user?.id, raw])

  const showImg = Boolean(src && !imgFailed)
  const label = user ? user.display_name || user.username || '' : ''
  const initials = initialsFrom(label)
  const px = compact ? 26 : size

  const avatarNode = showImg ? (
    <img
      className={`user-avatar-img${shape === 'square' ? ' user-avatar-img--square' : ''}`}
      src={src}
      alt=""
      width={px}
      height={px}
      loading="lazy"
      decoding="async"
      onError={() => setImgFailed(true)}
    />
  ) : (
    <span
      className={`user-avatar-fallback${user ? '' : ' user-avatar-fallback--empty'}${shape === 'square' ? ' user-avatar-fallback--square' : ''}`}
      style={{ width: px, height: px, fontSize: compact ? 10 : 11 }}
      aria-hidden
    >
      {user ? initials || '?' : '—'}
    </span>
  )

  const nameNode = showName ? (
    <span className="user-avatar-name">{user ? label || user.username : 'Unassigned'}</span>
  ) : null

  const inner = (
    <>
      {avatarNode}
      {nameNode}
    </>
  )

  const cls = `user-avatar${compact ? ' user-avatar--compact' : ''}${className ? ` ${className}` : ''}`

  if (linkToProfile && user?.id) {
    return (
      <Link to={`/users/${user.id}`} className={`${cls} user-avatar--link`} onClick={(e) => e.stopPropagation()}>
        {inner}
      </Link>
    )
  }

  return <span className={cls}>{inner}</span>
}
