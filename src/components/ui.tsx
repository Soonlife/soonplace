import type { ButtonHTMLAttributes } from 'react'

import soonDark from '../assets/brand/soon-dark.png'
import soonLight from '../assets/brand/soon-light.png'
import { categories, type Category } from '../data/places'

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

/** 테마 필터 칩 묶음. 선택된 칩을 다시 누르면 필터가 해제된다. */
export function CategoryChips({
  className,
  value,
  onChange,
}: {
  className: string
  value: Category | null
  onChange: (category: Category | null) => void
}) {
  return (
    <div className={className} role="group" aria-label="가게 테마">
      {categories.map((name) => (
        <Chip
          key={name}
          label={name}
          active={value === name}
          onClick={() => onChange(value === name ? null : name)}
        />
      ))}
    </div>
  )
}
