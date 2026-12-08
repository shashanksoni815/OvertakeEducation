import fs from 'node:fs'
import path from 'node:path'
import request from 'supertest'
import { describe, it, expect } from 'vitest'
import { createSsrServer } from '../server/index'
import { renderPage } from '../src/entry-server'

describe('Phase 6 Part B: PWA Cache Exclusions, Manifest, Security CSP & Legal Pages', () => {
  it('sets CSP worker-src and manifest-src directives cleanly', async () => {
    const { app } = await createSsrServer({
      isProd: false,
      renderOverride: renderPage,
    })

    const res = await request(app).get('/privacy')
    expect(res.status).toBe(200)
    const csp =
      res.headers['content-security-policy'] ||
      res.headers['content-security-policy-report-only'] ||
      ''
    expect(csp).toContain("worker-src 'self'")
    expect(csp).toContain("manifest-src 'self'")
    expect(res.text).toContain('[LEGAL REVIEW REQUIRED]')
  })

  it('serves /cookies, /parents, and /offline pages cleanly', async () => {
    const cookiesPage = await renderPage('/cookies')
    expect(cookiesPage.statusCode).toBe(200)
    expect(cookiesPage.html).toContain('Essential cookies only')

    const parentsPage = await renderPage('/parents')
    expect(parentsPage.statusCode).toBe(200)
    expect(parentsPage.html).toContain('Parents &amp; Guardians')

    const offlinePage = await renderPage('/offline')
    expect(offlinePage.statusCode).toBe(200)
    expect(offlinePage.noindex).toBe(true)
    expect(offlinePage.html).toContain('offline')
  })

  it('validates manifest.webmanifest fields and Workbox sw.js exclusion rules for private routes', () => {
    const manifestPath = path.resolve(import.meta.dirname, '../public/manifest.webmanifest')
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    expect(manifest.start_url).toBe('/?source=pwa')
    expect(manifest.display).toBe('standalone')
    expect(Array.isArray(manifest.shortcuts)).toBe(true)
    expect(manifest.shortcuts.length).toBeGreaterThanOrEqual(2)
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)

    const swPath = path.resolve(import.meta.dirname, '../dist/client/sw.js')
    if (fs.existsSync(swPath)) {
      const swCode = fs.readFileSync(swPath, 'utf8')
      expect(swCode).toContain('/api/auth')
      expect(swCode).toContain('/api/admin')
      expect(swCode).toContain('/api/me')
      expect(swCode).toContain('NetworkOnly')
      expect(swCode).toContain('pages-cache')
      expect(swCode).toContain('cloudinary-images-cache')
    }
  })
})
