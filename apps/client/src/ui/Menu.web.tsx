import { type CSSProperties, useRef } from 'react'
import type { MenuProps } from './Menu'
import { useTheme } from './theme'

/** A modal dialog of the browser: it is on top, and a click beside it only closes it. */
export function Menu({ label, sections, children }: MenuProps) {
  const menu = useRef<HTMLDialogElement>(null)
  const theme = useTheme()
  const close = () => menu.current?.close()

  /** Under the button, their sides in line that are nearest to the edge. */
  const open = (button: HTMLElement) => {
    const { bottom, left, right } = button.getBoundingClientRect()
    const { style } = menu.current!
    style.top = `${bottom + 8}px`
    const width = document.documentElement.clientWidth
    const onLeft = left + right < width
    style.left = onLeft ? `${left}px` : 'auto'
    style.right = onLeft ? 'auto' : `${width - right}px`
    menu.current!.showModal()
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        onClick={e => open(e.currentTarget)}
        style={plain}
      >
        {children}
      </button>
      {/* What is beside it counts as the dialog itself. */}
      <dialog
        ref={menu}
        aria-label={label}
        onClick={e => e.target === e.currentTarget && close()}
        style={{ ...dialog, background: theme.menu, color: theme.text as string }}
      >
        <div role="menu" style={{ padding: '6px 0' }}>
          {sections.map((items, s) => (
            <div key={s} style={s ? { borderTop: `1px solid ${theme.border as string}` } : undefined}>
              {items.map(({ title, danger, chosen, onPress }, i) => (
                <button
                  key={i}
                  type="button"
                  role={chosen === undefined ? 'menuitem' : 'menuitemradio'}
                  aria-checked={chosen}
                  onClick={() => {
                    close()
                    onPress()
                  }}
                  style={{ ...plain, ...item, color: (danger ? theme.danger : theme.text) as string }}
                >
                  {title}
                  {chosen && <span aria-hidden>✓</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </dialog>
    </>
  )
}

const plain: CSSProperties = {
  display: 'block',
  padding: 0,
  border: 0,
  background: 'none',
  cursor: 'pointer',
}
const item: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 24,
  width: '100%',
  padding: '12px 16px',
  font: '16px system-ui',
  textAlign: 'start',
}
const dialog: CSSProperties = {
  bottom: 'auto',
  margin: 0,
  minWidth: 180,
  padding: 0,
  border: 0,
  borderRadius: 12,
  boxShadow: '0 4px 24px rgba(0, 0, 0, 0.25)',
}
