import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')
const requireFromBackend = createRequire(path.join(repoRoot, 'backend', 'package.json'))
const autocannon = requireFromBackend('autocannon') as typeof import('autocannon')

const TARGET_URL =
  process.env.LOAD_TEST_URL ||
  'http://localhost:3000/ncert-solutions/class-10/maths/chapter-1-real-numbers/exercise-1-1'
const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET || 'overtake_revalidate_secret_dev'

async function runBenchmark(title: string, url: string, durationSec: number, connections: number) {
  console.log(`\n🚀 Running load test: ${title} (${url}) ...`)
  const result = await autocannon({
    url,
    connections,
    duration: durationSec,
    headers: {
      'Accept-Encoding': 'gzip',
    },
  })

  console.log({
    title,
    requestsTotal: result.requests.total,
    rpsAvg: Math.round(result.requests.average),
    latencyAvgMs: Number(result.latency.average.toFixed(2)),
    latencyP95Ms: (result.latency as { p95?: number }).p95 ?? result.latency.p97_5,
    latencyP99Ms: result.latency.p99,
    non2xx: result.non2xx,
    errors: result.errors,
  })
  return result
}

async function main() {
  const revalidateUrl = new URL('/__revalidate', TARGET_URL).toString()
  // 1. Prime or flush cache cleanly for uncached baseline check
  await fetch(revalidateUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-revalidate-secret': REVALIDATE_SECRET,
    },
    body: JSON.stringify({ path: new URL(TARGET_URL).pathname }),
  }).catch(() => {})

  // Uncached bypass query string triggers fresh SSR render without LRU cache key match
  const uncachedUrl = `${TARGET_URL}?nocache=1`
  await runBenchmark('Uncached Exercise SSR (?nocache=1)', uncachedUrl, 5, 10)

  // Warm cache with 1 request
  await fetch(TARGET_URL)
  await runBenchmark('LRU-Cached Exercise SSR', TARGET_URL, 5, 25)
}

main().catch((err) => {
  console.error('Load test failed:', err)
  process.exit(1)
})
