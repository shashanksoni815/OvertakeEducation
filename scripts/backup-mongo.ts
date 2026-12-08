import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')
const requireFromBackend = createRequire(path.join(repoRoot, 'backend', 'package.json'))
const dotenv = requireFromBackend('dotenv') as typeof import('dotenv')
const mongoose = requireFromBackend('mongoose') as typeof import('mongoose')
const { EJSON } = mongoose.mongo.BSON

dotenv.config({ path: path.join(repoRoot, 'backend', '.env') })

async function exportBackup() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education'
  await mongoose.connect(uri)
  const db = mongoose.connection.db
  if (!db) throw new Error('Database handle unavailable')

  const collections = await db.listCollections().toArray()
  const payload: Record<string, unknown[]> = {}

  for (const col of collections) {
    payload[col.name] = await db.collection(col.name).find({}).toArray()
  }

  const outDir = path.join(repoRoot, 'backups')
  await fsp.mkdir(outDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const outFile = path.join(outDir, `overtake-backup-${stamp}.json`)

  await fsp.writeFile(
    outFile,
    EJSON.stringify({ exportedAt: new Date().toISOString(), collections: payload }),
    'utf8',
  )
  await mongoose.disconnect()
  console.log(`✅ Exported ${collections.length} collections to ${outFile}`)
  return outFile
}

async function restoreBackup(filePath: string) {
  const resolved = path.isAbsolute(filePath) ? filePath : path.resolve(repoRoot, filePath)
  if (!fs.existsSync(resolved)) {
    throw new Error(`Backup file not found: ${resolved}`)
  }

  const raw = EJSON.parse(await fsp.readFile(resolved, 'utf8')) as {
    collections: Record<string, Record<string, unknown>[]>
  }

  const uri = process.env.BACKUP_TARGET_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education'
  await mongoose.connect(uri)
  const db = mongoose.connection.db
  if (!db) throw new Error('Database handle unavailable')

  for (const [name, docs] of Object.entries(raw.collections)) {
    if (!Array.isArray(docs) || docs.length === 0) continue
    const col = db.collection(name)
    await col.deleteMany({})
    await col.insertMany(docs)
  }

  await mongoose.disconnect()
  console.log(`✅ Restored collections cleanly from ${resolved}`)
}

const cmd = process.argv[2] || 'export'
if (cmd === 'export') {
  exportBackup().catch((err) => {
    console.error('❌ Backup failed:', err)
    process.exit(1)
  })
} else if (cmd === 'restore') {
  const file = process.argv[3]
  if (!file) {
    console.error('Usage: npx --prefix backend tsx scripts/backup-mongo.ts restore <backup-file-path>')
    process.exit(1)
  }
  restoreBackup(file).catch((err) => {
    console.error('❌ Restore failed:', err)
    process.exit(1)
  })
}
