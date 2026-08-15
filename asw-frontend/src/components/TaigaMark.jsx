import './TaigaMark.css'

/**
 * Logo Taiga (mateix que la pantalla de login).
 * @param {'md'|'sm'|'xs'} size — md = 72px (login), sm = 48px, xs = 28px (dins del cercador).
 */
export default function TaigaMark({ className = '', size = 'md' }) {
  const shapes = (
    <>
      <span className="taiga-shape taiga-a" />
      <span className="taiga-shape taiga-b" />
      <span className="taiga-shape taiga-c" />
      <span className="taiga-shape taiga-d" />
      <span className="taiga-shape taiga-e" />
    </>
  )

  if (size === 'sm' || size === 'xs') {
    return (
      <div
        className={`taiga-mark taiga-mark--${size} ${className}`.trim()}
        aria-hidden="true"
      >
        <div className="taiga-mark-inner">{shapes}</div>
      </div>
    )
  }

  return (
    <div className={`taiga-mark taiga-mark--md ${className}`.trim()} aria-hidden="true">
      {shapes}
    </div>
  )
}
