import type { ButtonHTMLAttributes } from 'react'

import soonDark from '../assets/brand/soon-dark.png'
import soonLight from '../assets/brand/soon-light.png'

export function BrandTitle({ className = '' }: { className?: string }) {
  return (
    <h1 className={`brand-title ${className}`} aria-label="순플레이스">
      <span className="brand-soon" aria-hidden="true">
        <img className="is-light" src={soonLight} alt="" />
        <img className="is-dark" src={soonDark} alt="" />
      </span>
      <span aria-hidden="true">플레이스</span>
    </h1>
  )
}

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  active: boolean
}

export function Chip({ label, active, ...props }: ChipProps) {
  return (
    <button type="button" className="chip chip-map" aria-pressed={active} {...props}>
      {label}
    </button>
  )
}
