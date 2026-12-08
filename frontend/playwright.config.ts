import fs from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

const msedgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const hasLocalEdge = !process.env.CI && fs.existsSync(msedgePath)

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    ...(hasLocalEdge ? { channel: 'msedge' } : {}),
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 5'],
        ...(hasLocalEdge ? { channel: 'msedge' } : {}),
      },
    },
  ],
})
