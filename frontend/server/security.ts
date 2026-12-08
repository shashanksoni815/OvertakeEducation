import crypto from 'node:crypto'
import type { Express, Request, Response, NextFunction } from 'express'
import helmet from 'helmet'

export function extractInlineScriptSha256Hashes(htmlTemplate: string): string[] {
  const hashes: string[] = []
  const scriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi
  let match: RegExpExecArray | null
  while ((match = scriptRegex.exec(htmlTemplate)) !== null) {
    const typeAttr = /type=["']([^"']+)["']/i.exec(match[0])
    if (typeAttr && typeAttr[1] !== 'text/javascript' && typeAttr[1] !== 'application/javascript') {
      continue
    }
    const content = match[1]
    if (content && content.trim().length > 0) {
      const hash = crypto.createHash('sha256').update(content, 'utf8').digest('base64')
      hashes.push(`'sha256-${hash}'`)
    }
  }
  return hashes
}

export function applySecurityMiddleware(
  app: Express,
  options: {
    isProd: boolean
    cspMode: 'report' | 'enforce'
    scriptHashes: string[]
  },
): void {
  const { isProd, cspMode, scriptHashes } = options
  const reportOnly = cspMode === 'report'

  const scriptSrc: string[] = ["'self'", ...scriptHashes]
  const connectSrc: string[] = ["'self'"]

  if (!isProd) {
    // Vite HMR dev client injects inline preamble and opens a WebSocket
    scriptSrc.push("'unsafe-inline'")
    connectSrc.push('ws://localhost:3000', 'ws://127.0.0.1:3000')
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        reportOnly,
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'https://i.ytimg.com'],
          frameSrc: ['https://www.youtube-nocookie.com'],
          fontSrc: ["'self'"],
          connectSrc,
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc,
          workerSrc: ["'self'"],
          manifestSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
        },
      },
      strictTransportSecurity: isProd
        ? { maxAge: 31536000, includeSubDomains: true }
        : false,
      xContentTypeOptions: true,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  )

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    )
    next()
  })
}
