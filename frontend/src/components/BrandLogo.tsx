import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

interface BrandLogoProps {
  className?: string
  showSubtitle?: boolean
  inverted?: boolean
}

export function BrandLogo({
  className,
  showSubtitle = false,
  inverted = false,
}: BrandLogoProps) {
  return (
    <Link
      to="/"
      className={cn(
        'group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none',
        className,
      )}
      aria-label="Overtake Education Home"
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] via-[#7C3AED] to-[#FF8A00] text-white shadow-md shadow-indigo-500/25 transition-transform duration-200 group-hover:scale-105">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 17L10.5 7L15 13L20 6"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 6H20V10.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading text-lg font-extrabold tracking-tight',
            inverted ? 'text-white' : 'text-ink',
          )}
        >
          Overtake
          <span className="text-[#FF8A00]">.</span>
          <span
            className={cn(
              'ml-1 font-bold',
              inverted ? 'text-indigo-200' : 'text-primary',
            )}
          >
            Edu
          </span>
        </span>
        {showSubtitle && (
          <span
            className={cn(
              'mt-0.5 text-[11px] font-medium',
              inverted ? 'text-slate-300' : 'text-muted',
            )}
          >
            Free NCERT • Class 6–12
          </span>
        )}
      </span>
    </Link>
  )
}
