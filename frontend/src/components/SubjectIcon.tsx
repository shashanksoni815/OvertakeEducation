import {
  Atom,
  BookOpen,
  Calculator,
  Cpu,
  Dna,
  FlaskConical,
  Globe2,
  Languages,
  ScrollText,
  Sparkles,
} from 'lucide-react'
import type { SubjectSlug } from '@/data/curriculum'
import { cn } from '@/lib/cn'

interface SubjectIconProps {
  subject: SubjectSlug
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const ICON_MAP = {
  maths: Calculator,
  science: Sparkles,
  physics: Atom,
  chemistry: FlaskConical,
  biology: Dna,
  english: BookOpen,
  hindi: Languages,
  'social-science': Globe2,
  sanskrit: ScrollText,
  computer: Cpu,
} as const

export function SubjectIcon({
  subject,
  color,
  size = 'md',
  className,
}: SubjectIconProps) {
  const Icon = ICON_MAP[subject]
  const sizeClasses = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-11 w-11 rounded-xl',
    lg: 'h-13 w-13 rounded-2xl',
  }[size]

  const iconSize = size === 'sm' ? 16 : size === 'md' ? 21 : 24

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center transition-transform duration-200',
        sizeClasses,
        className,
      )}
      style={{
        backgroundColor: `${color}1A`,
        color,
        border: `1px solid ${color}33`,
      }}
      aria-hidden="true"
    >
      <Icon size={iconSize} strokeWidth={2.1} />
    </span>
  )
}
