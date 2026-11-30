// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { createElement as h, act } from 'react'
import { createRoot } from 'react-dom/client'
import { Menu } from './Menu'
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom has no layout: give the opener and the menu fixed boxes (viewport 800 high, title bar 52).
const rect = (top: number, height: number) => ({ top, bottom: top + height, left: 0, right: 100, width: 100, height, x: 0, y: top, toJSON: () => ({}) })
function openMenu(button: { top: number; height: number }, menu: { top: number; height: number }): string {
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  document.documentElement.style.setProperty('--titlebar-h', '52px')
  const host = document.createElement('div'); host.style.overflowY = 'visible'; document.body.appendChild(host)
  const btn = document.createElement('button'); document.body.appendChild(btn)
  btn.getBoundingClientRect = () => rect(button.top, button.height) as DOMRect
  btn.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  const orig = HTMLElement.prototype.getBoundingClientRect
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    return (this.classList.contains('conv-menu') ? rect(menu.top, menu.height) : orig.call(this)) as DOMRect
  }
  const root = createRoot(host)
  act(() => root.render(h(Menu, { open: true, onClose: () => {} }, 'items')))
  HTMLElement.prototype.getBoundingClientRect = orig
  const m = host.querySelector('.conv-menu') as HTMLElement
  const t = m.style.translate
  act(() => root.unmount()); host.remove(); btn.remove()
  return t
}

describe('Menu stays in view (D-137, B-079)', () => {
  it('leaves a menu that fits alone', () => {
    expect(openMenu({ top: 400, height: 32 }, { top: 150, height: 240 })).toBe('')
  })
  it('opens an upward menu below its button when it would run off the top', () => {
    // button at 200–232; menu drawn above it from -40 → moves to start at 236
    expect(openMenu({ top: 200, height: 32 }, { top: -40, height: 236 })).toBe('0 276px')
  })
  it('opens a downward menu above its button when it would run off the bottom', () => {
    expect(openMenu({ top: 700, height: 32 }, { top: 736, height: 200 })).toBe('0 -240px')
  })
})
