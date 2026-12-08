import React, { useState, useEffect } from 'react'
import 'katex/dist/katex.min.css'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import katex from 'katex'
import { CheckCircle2, Play, ZoomIn, X, ExternalLink } from 'lucide-react'
import type { ContentBlock } from '@/types/content'
import { cn } from '@/lib/cn'
import { buildCloudinarySrcSet } from '@/lib/cloudinary'

// Customize sanitize schema to allow MathML / KaTeX elements and classes safely
const customSanitizeSchema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []),
    'math',
    'semantics',
    'mrow',
    'mi',
    'mo',
    'mn',
    'msup',
    'msub',
    'mfrac',
    'msqrt',
    'annotation',
    'span',
    'div',
  ],
  attributes: {
    ...defaultSchema.attributes,
    '*': ['className', 'style', 'ariaHidden', 'role', 'ariaLabel'],
    span: ['className', 'style'],
    div: ['className', 'style'],
    annotation: ['encoding'],
  },
}

interface BlockRendererProps {
  block: ContentBlock
  className?: string
  priority?: boolean
}

export function BlockRenderer({ block, className, priority = false }: BlockRendererProps) {
  switch (block.type) {
    case 'text':
      return <TextBlockRenderer markdown={block.markdown || (block as any).content || ''} className={className} />
    case 'math':
      return <MathBlockRenderer latex={block.latex} className={className} />
    case 'image':
      return (
        <ImageBlockRenderer
          src={block.src}
          alt={block.alt}
          caption={block.caption}
          width={block.width}
          height={block.height}
          className={className}
          priority={priority}
        />
      )
    case 'table':
      return <TableBlockRenderer headers={block.headers} rows={block.rows} className={className} />
    case 'video':
      return <VideoBlockRenderer youtubeId={block.youtubeId} title={block.title} className={className} />
    case 'finalAnswer':
      return <FinalAnswerBlockRenderer markdown={block.markdown || (block as any).answer || ''} className={className} />
    default:
      return null
  }
}

export function TextBlockRenderer({ markdown, className }: { markdown: string; className?: string }) {
  return (
    <div
      className={cn(
        'prose prose-slate dark:prose-invert max-w-none text-ink text-sm sm:text-base leading-relaxed',
        'prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5',
        'prose-headings:font-bold prose-headings:text-ink',
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex, [rehypeSanitize, customSanitizeSchema]]}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  )
}

export function MathBlockRenderer({ latex, className }: { latex: string; className?: string }) {
  const html = React.useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
      })
    } catch {
      return latex
    }
  }, [latex])

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Scrollable math expression"
      className={cn(
        'my-3 overflow-x-auto rounded-xl border border-line/60 bg-surface-alt/50 px-4 py-3 text-center text-ink shadow-xs',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export function ImageBlockRenderer({
  src,
  alt,
  caption,
  width,
  height,
  className,
  priority = false,
}: {
  src: string
  alt: string
  caption?: string
  width: number
  height: number
  className?: string
  priority?: boolean
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false)

  useEffect(() => {
    if (!lightboxOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxOpen])

  return (
    <>
      <figure className={cn('my-4 flex flex-col items-center', className)}>
        <div
          role="button"
          tabIndex={0}
          aria-label={`View enlarged diagram: ${alt}`}
          onClick={() => setLightboxOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setLightboxOpen(true)
          }}
          className="group relative cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-sm transition-transform duration-200 hover:scale-[1.01]"
        >
          <img
            src={src}
            srcSet={buildCloudinarySrcSet(src) || undefined}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 768px, 1024px"
            alt={alt}
            width={width}
            height={height}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={priority ? 'high' : undefined}
            className="max-h-[360px] w-auto max-w-full rounded-xl object-contain"
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg bg-slate-900/70 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-xs opacity-0 transition-opacity group-hover:opacity-100">
            <ZoomIn className="h-3 w-3" />
            <span>Click to zoom</span>
          </div>
        </div>
        {caption && (
          <figcaption className="mt-2 text-center text-xs font-medium text-muted">
            {caption}
          </figcaption>
        )}
      </figure>

      {/* Accessible Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[90vh] max-w-[90vw] overflow-auto rounded-3xl border border-white/20 bg-surface p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between border-b border-line pb-2">
              <span className="text-xs font-semibold text-muted">{caption || alt}</span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close image viewer"
                className="rounded-xl p-1 text-muted transition-colors hover:bg-surface-alt hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={src}
              alt={alt}
              className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </>
  )
}

export function TableBlockRenderer({
  headers,
  rows,
  className,
}: {
  headers: string[]
  rows: string[][]
  className?: string
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Scrollable data table"
      className={cn('my-4 overflow-x-auto rounded-2xl border border-line bg-surface shadow-xs', className)}
    >
      <table className="w-full border-collapse text-left text-xs sm:text-sm text-ink">
        <thead>
          <tr className="border-b border-line bg-surface-alt/80 font-bold text-ink">
            {headers.map((head, idx) => (
              <th key={idx} className="px-4 py-3 first:pl-5 last:pr-5">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="transition-colors hover:bg-surface-alt/40">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-4 py-3 first:pl-5 last:pr-5 text-ink/90">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function VideoBlockRenderer({
  youtubeId,
  title,
  className,
}: {
  youtubeId: string
  title: string
  className?: string
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  const watchUrl = `https://www.youtube.com/watch?v=${youtubeId}`
  const embedUrl = `https://www.youtube-nocookie.com/embed/${youtubeId}`

  return (
    <div className={cn('my-4 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm', className)}>
      {isPlaying ? (
        <div className="relative aspect-video w-full">
          <iframe
            src={`${embedUrl}?autoplay=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      ) : (
        <>
          <div
            role="button"
            tabIndex={0}
            aria-label={`Play video: ${title}`}
            onClick={() => setIsPlaying(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setIsPlaying(true)
            }}
            className="group relative aspect-video w-full cursor-pointer overflow-hidden bg-slate-900"
          >
            <img
              src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
              alt={title}
              width={480}
              height={360}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-slate-950/30 transition-colors group-hover:bg-slate-950/20" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FF8A00] text-white shadow-xl shadow-orange-500/30 transition-transform duration-200 group-hover:scale-110">
                <Play className="ml-1 h-6 w-6 fill-current" />
              </div>
            </div>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl bg-slate-950/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xs">
              <span className="truncate">{title}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-line bg-surface-alt/50 px-3.5 py-2 text-xs">
            <span className="truncate font-medium text-muted">{title}</span>
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-bold text-primary hover:underline"
            >
              Watch on YouTube
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <noscript>
            <iframe
              src={embedUrl}
              title={title}
              width="560"
              height="315"
              allowFullScreen
            />
          </noscript>
        </>
      )}
    </div>
  )
}

export function FinalAnswerBlockRenderer({
  markdown,
  className,
}: {
  markdown: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'my-4 rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/10 p-4 sm:p-5 shadow-xs dark:bg-emerald-950/20',
        className,
      )}
    >
      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-5 w-5" />
        <span className="text-xs font-black uppercase tracking-wider">Final Answer</span>
      </div>
      <div className="mt-2 text-sm sm:text-base font-semibold text-ink">
        <ReactMarkdown
          remarkPlugins={[remarkMath]}
          rehypePlugins={[rehypeKatex, [rehypeSanitize, customSanitizeSchema]]}
        >
          {markdown}
        </ReactMarkdown>
      </div>
    </div>
  )
}
