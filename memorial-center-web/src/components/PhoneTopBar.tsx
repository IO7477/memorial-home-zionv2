import { Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from './BrandMark'

export interface PhoneTopBarProps {
  title?: string
  /** Where the logo goes: the park home for visitors, the account overview when signed in. */
  homeTo?: string
  menuOpen?: boolean
  onMenuClick?: () => void
}

export function PhoneTopBar({
  title = 'Memorial Home Zion',
  homeTo = '/home?slide=home',
  menuOpen = false,
  onMenuClick,
}: PhoneTopBarProps) {
  return (
    <header
      className="flex h-[60px] shrink-0 items-center justify-between border-b px-4"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <Link to={homeTo} className="flex items-center gap-2 min-w-0">
        <BrandMark size={32} />
        <span className="truncate text-display-s" style={{ color: 'var(--color-ink-primary)' }}>
          {title}
        </span>
      </Link>

      <button
        type="button"
        onClick={onMenuClick}
        aria-expanded={menuOpen}
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
        style={{
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-ink-primary)',
          backgroundColor: 'var(--color-surface-card)',
        }}
      >
        {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
      </button>
    </header>
  )
}
