import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import UserAvatar from './UserAvatar.jsx'
import { assignIssue } from '../lib/issueApi.js'
import './IssueAssignControl.css'

const MENU_GAP = 6
const MENU_WIDTH = 220

function computeMenuStyle(triggerEl) {
  const rect = triggerEl.getBoundingClientRect()
  const width = Math.min(MENU_WIDTH, window.innerWidth - 16)
  let left = rect.right - width
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8))

  const spaceBelow = window.innerHeight - rect.bottom - MENU_GAP
  const spaceAbove = rect.top - MENU_GAP
  const openDown = spaceBelow >= spaceAbove

  if (openDown) {
    return {
      position: 'fixed',
      top: rect.bottom + MENU_GAP,
      left,
      width,
      maxHeight: Math.max(100, spaceBelow - 8),
    }
  }

  return {
    position: 'fixed',
    bottom: window.innerHeight - rect.top + MENU_GAP,
    left,
    width,
    maxHeight: Math.max(100, spaceAbove - 8),
  }
}

export default function IssueAssignControl({
  issue,
  users = [],
  apiKey,
  onAssigned,
  onError,
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [menuStyle, setMenuStyle] = useState(null)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setMenuStyle(null)
      return
    }

    function updatePosition() {
      if (triggerRef.current) {
        setMenuStyle(computeMenuStyle(triggerRef.current))
      }
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, users.length])

  useEffect(() => {
    if (!open) return
    function onDocClick(e) {
      const target = e.target
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function pickUser(user) {
    if (busy || disabled) return
    setBusy(true)
    try {
      await assignIssue(apiKey, issue.id, user.id)
      onAssigned?.(issue.id, user)
      setOpen(false)
    } catch (e) {
      onError?.(String(e.message || e))
    } finally {
      setBusy(false)
    }
  }

  const isDisabled = disabled || busy

  const menu =
    open &&
    menuStyle &&
    createPortal(
      <div
        ref={menuRef}
        className="issue-assign-menu issue-assign-menu--floating"
        style={menuStyle}
        role="listbox"
        aria-label="Choose user"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="issue-assign-menu-title">Assign to</p>
        <ul className="issue-assign-user-list">
          {users.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                role="option"
                className="issue-assign-user-option"
                disabled={isDisabled}
                aria-selected={issue.assigned_to?.id === user.id}
                onClick={() => pickUser(user)}
              >
                <UserAvatar user={user} compact showName shape="square" />
              </button>
            </li>
          ))}
        </ul>
      </div>,
      document.body,
    )

  return (
    <div
      className="issue-assign-control"
      ref={rootRef}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`issue-assign-trigger${open ? ' issue-assign-trigger--open' : ''}`}
        disabled={isDisabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Assign issue #${issue.id}`}
        onClick={() => setOpen((v) => !v)}
      >
        <UserAvatar user={issue.assigned_to} compact showName className="user-avatar--list-assign" />
        <span className="issue-assign-trigger-caret" aria-hidden>
          ▾
        </span>
      </button>
      {menu}
    </div>
  )
}
