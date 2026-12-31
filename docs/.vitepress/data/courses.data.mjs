import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DOCS_DIR = path.resolve(__dirname, '../..')

function parseProgramYears(relPath) {
  const raw = fs.readFileSync(path.join(DOCS_DIR, relPath), 'utf8')
  const years = {}
  let current = null
  for (const line of raw.split('\n')) {
    const h = line.match(/^##\s+(.+)$/)
    if (h) {
      const heading = h[1].trim()
      if (heading === 'Year 1') current = 1
      else if (heading === 'Year 2') current = 2
      else if (heading === 'Year 3') current = 3
      else if (heading === 'Year 4') current = 4
      else if (heading === 'Major Electives') current = 5
      else current = null
      continue
    }
    if (current == null) continue
    const m = line.match(/^\|\s*\[([A-Z]{4}\s+\d{4})\]\(\.\.\/courses\/([^)]+)\.md\)/)
    if (m) {
      years[m[1]] = current
    }
  }
  return years
}

function parseDeps(raw, kindDefault) {
  if (!raw || raw.trim() === 'None' || raw.trim() === '—') return []
  const cleaned = raw.replace(/\[verify:[^\]]*\]/g, '').trim()
  const out = []
  // Split semicolon-separated AND groups
  for (const clause of cleaned.split(';')) {
    const trimmed = clause.trim()
    if (!trimmed) continue
    const isOr = /\bor\b/i.test(trimmed)
    const codes = []
    const re = /\b([A-Z]{4}\s+\d{4})\b/g
    let match
    while ((match = re.exec(trimmed)) !== null) {
      codes.push(match[1])
    }
    codes.forEach((code, idx) => {
      let kind = kindDefault
      if (kindDefault === 'req' && isOr) {
        kind = idx === 0 && codes.length === 2 && /\(B-\)/.test(trimmed) ? 'req' : 'alt'
      }
      out.push({ source: code, kind, clause: trimmed })
    })
  }
  return out
}

function loadCourses() {
  const csYears = parseProgramYears('cs/index.md')
  const itYears = parseProgramYears('it/index.md')
  const ceYears = parseProgramYears('ce/index.md')
  const mathYears = parseProgramYears('math/index.md')
  const coursesDir = path.join(DOCS_DIR, 'courses')
  const courses = []
  const byCode = new Map()

  for (const file of fs.readdirSync(coursesDir).filter((f) => f.endsWith('.md') && f !== 'index.md').sort()) {
    const raw = fs.readFileSync(path.join(coursesDir, file), 'utf8')
    const slug = file.slice(0, -3)
    const titleMatch = raw.match(/^title:\s*"([^"]+)"/m)
    const fullTitle = titleMatch ? titleMatch[1] : slug.replace('-', ' ').toUpperCase()
    const [code, ...rest] = fullTitle.split(' — ')
    const name = rest.join(' — ').trim()

    const field = (label) => {
      const m = raw.match(new RegExp(`^-\\s*\\*\\*${label}:\\*\\*\\s*(.+)$`, 'm'))
      return m ? m[1].trim() : ''
    }

    const stripInlineMd = (s) =>
      s
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim()

    const prerequisitesRaw = stripInlineMd(field('Prerequisites'))
    const corequisitesRaw = stripInlineMd(field('Corequisites'))
    const antirequisitesRaw = stripInlineMd(field('Antirequisites'))
    const programsRaw = stripInlineMd(field('Programs'))
    const difficultyRaw = stripInlineMd(field('Difficulty'))

    const standing = /Senior Standing/i.test(prerequisitesRaw)
      ? 'Senior'
      : /Junior Standing/i.test(prerequisitesRaw)
        ? 'Junior'
        : null

    const syllabusMatches = raw.match(/\/syllabi\/[^\s)]+\.pdf/g) ?? []
    const hasSyllabus = syllabusMatches.length > 0

    const csYear = csYears[code] ?? null
    const itYear = itYears[code] ?? null
    const ceYear = ceYears[code] ?? null
    const mathYear = mathYears[code] ?? null

    const course = {
      code,
      slug,
      name,
      href: `/courses/${slug}`,
      csYear,
      itYear,
      ceYear,
      mathYear,
      programsRaw,
      prerequisitesRaw: prerequisitesRaw || 'None',
      corequisitesRaw: corequisitesRaw || '',
      antirequisitesRaw: antirequisitesRaw || '',
      difficulty: difficultyRaw || 'TODO',
      standing,
      hasSyllabus,
      syllabusCount: syllabusMatches.length,
    }
    courses.push(course)
    byCode.set(code, { course, prereqs: parseDeps(prerequisitesRaw, 'req'), coreqs: parseDeps(corequisitesRaw, 'coreq') })
  }

  const edges = []
  const seen = new Set()
  for (const [target, info] of byCode.entries()) {
    for (const dep of [...info.prereqs, ...info.coreqs]) {
      if (!byCode.has(dep.source) || dep.source === target) continue
      const key = `${dep.source}->${target}:${dep.kind}`
      if (seen.has(key)) continue
      seen.add(key)
      edges.push({
        id: key,
        source: dep.source,
        target,
        kind: dep.kind, // 'req' | 'alt' | 'coreq'
        clause: dep.clause,
      })
    }
  }

  return { courses, edges }
}

export default {
  watch: ['../../courses/*.md', '../../cs/index.md', '../../it/index.md', '../../ce/index.md', '../../math/index.md'],
  load() {
    return loadCourses()
  },
}
