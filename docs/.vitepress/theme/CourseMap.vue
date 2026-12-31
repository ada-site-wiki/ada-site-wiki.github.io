<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { data as graphData } from '../data/courses.data.mjs'

const NODE_W = 160
const NODE_H = 48
const COL_GAP = 22
const SUBROW_GAP = 36
const LAYER_GAP = 30
const FRAME_PAD_X = 18
const FRAME_PAD_TOP = 34
const FRAME_PAD_BOTTOM = 16
const LABEL_GUTTER = 52
const CANVAS_PAD = 20
const STAGE_LEFT = CANVAS_PAD + LABEL_GUTTER

const program = ref('cs') // 'cs' | 'it' | 'ce' | 'math'
const showElectives = ref(false)
const selectedCode = ref(null)
const hoveredCode = ref(null)
const inspectorOpen = ref(false)
const zoom = ref(1)
const viewportRef = ref(null)

// Year placement for major electives when toggled on (no separate 5th layer).
// Each elective lands inside the year frame where students can naturally take it.
const ELECTIVE_YEAR_HINTS = {
  cs: {
    'INFT 4733': 3, // prereqs done by Y2 (MATH 1101, MATH 3501, CSCI 2303)
    'CSCI 4836': 3, // prereq CSCI 2304 (Y3 Fall)
    'CSCI 4700': 3, // prereqs MATH 2406, MATH 3501, CSCI 2304 (same as CSCI 3613)
    'CSCI 3511': 4, // Senior Standing
    'CSCI 4701': 4, // prereq CSCI 4734 (Sr)
    'CSCI 4702': 4,
    'CSCI 4703': 4,
    'CSCI 4731': 4, // coreq CSCI 3612 (Y4)
    'CSCI 4734': 4, // Senior Standing
    'ENCE 4700': 4, // Senior Standing
    'INFT 3507': 4, // prereq CSCI 3510 (Y3 Spring)
    'MATH 4700': 4, // Senior Standing (Math core)
    'MATH 4800': 4,
  },
  it: {
    'CSCI 3509': 3, // Junior Standing
    'CSCI 3612': 3, // prereq CSCI 3509
    'CSCI 3613': 3, // prereqs MATH 2406, CSCI 2304
    'INFT 3506': 3, // prereq INFT 2302
    'CSCI 4731': 4, // coreq CSCI 3612 (per CS table)
    'ENCE 4700': 4, // Senior Standing
    'INFT 3507': 4, // prereq CSCI 2303 (Y3 Spring)
    'INFT 4732': 4, // prereq CSCI 2303 (Y3 Spring)
    'INFT 4733': 4, // prereq CSCI 2303 (Y3 Spring)
    'INFT 4834': 4, // prereq CSCI 3615 (Y3 Fall)
    'INFT 4836': 4, // Senior Standing
  },
  ce: {
    'ELNG 3500': 3,
    'ELNG 3501': 3,
    'ENCE 4807': 3, // prereq MATH 2305 (Y2)
    'CSCI 3510': 3, // prereq CSCI 2406 (Y3 Fall)
    'CSCI 2405': 4, // Senior Standing
    'CSCI 4701': 4, // prereq CSCI 4734 (Sr)
    'CSCI 4734': 4, // Senior Standing
    'ENCE 4700': 4, // Senior Standing
    'ENCE 4733': 4, // Senior Standing; ENCE 3504
    'ENCE 4735': 4, // ENCE 3608 (Y4); CSCI 4734 (Sr)
    'ENCE 4833': 4, // Senior Standing
    'EPEN 4700': 4,
    'INFT 4700': 4, // Senior Standing
    'INFT 4732': 4, // prereq CSCI 2303 (Y4 Spring)
    'INFT 4733': 4, // prereq CSCI 2303 (Y4 Spring)
    'INFT 4836': 4, // Senior Standing
    'MENG 4700': 4, // Senior Standing
  },
  math: {
    'MATH 3605': 3,
    'MATH 3606': 3,
    'MATH 3607': 3,
    'MATH 3608': 3,
    'MATH 3609': 3,
    'MATH 3610': 3,
    'MATH 3611': 3,
    'MATH 3612': 3,
    'MATH 3613': 3,
    'MATH 3614': 3,
    'MATH 4702': 3, // Junior Standing
    'MATH 4703': 4, // 47xx
  },
}

// Curated trunk column hints per program (keeps trunks straight and crossings minimal).
// Any course added later via PR falls back cleanly to an automatic slot.
const COLUMN_HINTS = {
  cs: {
    // Year 1
    'MATH 1111': 0,
    'SITE 1101': 6,
    // Year 2
    'MATH 1222': 0,
    'PHYS 1201': 1,
    'MATH 3501': 2,
    'CSCI 1101': 3,
    'MATH 1101': 4,
    'ENCE 2301': 5,
    'CSCI 2303': 6,
    'CSCI 1202': 3,
    // Year 3
    'MATH 2406': 1,
    'CSCI 2304': 3,
    'CSCI 2406': 5,
    'CSCI 3613': 1,
    'CSCI 3615': 3,
    'CSCI 3510': 5,
    // Year 3 electives
    'CSCI 4700': 1,
    'CSCI 4836': 3,
    'INFT 4733': 5,
    // Year 4
    'CSCI 3509': 0,
    'CSCI 2408': 2,
    'CSCI 2407': 4,
    'SITE 4790': 5,
    'SITE 4890': 6,
    'CSCI 3612': 0,
    // Year 4 electives
    'CSCI 4731': 0,
    'CSCI 3511': 1,
    'CSCI 4734': 2,
    'CSCI 4701': 2,
    'CSCI 4702': 3,
    'CSCI 4703': 4,
    'INFT 3507': 5,
    'ENCE 4700': 6,
    'MATH 4700': 0,
    'MATH 4800': 1,
  },
  it: {
    // Year 1
    'MATH 1111': 0,
    'SITE 1101': 5,
    // Year 2
    'MATH 1222': 0,
    'PHYS 1201': 1,
    'MATH 2406': 2,
    'CSCI 1101': 3,
    'MATH 1101': 4,
    'MATH 3501': 5,
    'INFT 2404': 6,
    'CSCI 1202': 3,
    // Year 3
    'INFT 2302': 2,
    'CSCI 2304': 3,
    'CSCI 2303': 4,
    'INFT 2303': 5,
    'CSCI 3615': 3,
    'INFT 2405': 5,
    // Year 3 electives
    'CSCI 3509': 0,
    'CSCI 3612': 0,
    'INFT 3506': 2,
    'CSCI 3613': 3,
    // Year 4
    'INFT 3611': 0,
    'SITE 4790': 1,
    'SITE 4890': 2,
    'INFT 3508': 4,
    'INFT 3609': 5,
    'INFT 3610': 6,
    // Year 4 electives
    'CSCI 4731': 0,
    'INFT 4836': 1,
    'INFT 4834': 3,
    'INFT 4732': 4,
    'INFT 4733': 5,
    'INFT 3507': 6,
    'ENCE 4700': 2,
  },
  ce: {
    // Year 1
    'MATH 1111': 0,
    'SITE 1101': 6,
    // Year 2
    'MATH 1222': 0,
    'PHYS 1201': 1,
    'MATH 2305': 2,
    'MATH 3501': 3,
    'CSCI 1101': 4,
    'MATH 1101': 5,
    'ENCE 2301': 6,
    'CHEM 1201': 7,
    'PHYS 2202': 1,
    'CSCI 1202': 4,
    // Year 3
    'MATH 2406': 0,
    'ENCE 2402': 1,
    'ENCE 4710': 2,
    'CSCI 2304': 4,
    'CSCI 2406': 6,
    'ENCE 3504': 1,
    // Year 3 electives
    'ENCE 4807': 2,
    'ELNG 3500': 3,
    'ELNG 3501': 5,
    'CSCI 3510': 6,
    // Year 4
    'ENCE 3608': 1,
    'SITE 4790': 2,
    'SITE 4890': 3,
    'CSCI 2303': 5,
    'ENCE 4731': 6,
    'ENCE 4709': 1,
    // Year 4 electives
    'ENCE 4733': 0,
    'CSCI 4734': 1,
    'ENCE 4735': 1,
    'CSCI 4701': 2,
    'CSCI 2405': 3,
    'ENCE 4700': 4,
    'INFT 4732': 5,
    'INFT 4733': 6,
    'ENCE 4833': 7,
    'EPEN 4700': 0,
    'INFT 4700': 2,
    'INFT 4836': 3,
    'MENG 4700': 4,
  },
  math: {
    // Year 1
    'MATH 1111': 0,
    'SITE 1101': 5,
    // Year 2
    'MATH 1222': 0,
    'MATH 2402': 1,
    'MATH 2404': 2,
    'PHYS 1201': 3,
    'MATH 1101': 4,
    'MATH 3501': 5,
    'MATH 2403': 6,
    'CSCI 1101': 7,
    // Year 3
    'MATH 3502': 0,
    'MATH 2305': 1,
    'MATH 2406': 2,
    'MATH 3600': 3,
    'MATH 2300': 4,
    'MATH 3504': 5,
    // Year 4
    'MATH 3604': 0,
    'MATH 3601': 1,
    'MATH 2401': 4,
    'MATH 4700': 5,
    'MATH 4800': 6,
    'MATH 4890': 7,
    // Year 4 elective
    'MATH 4703': 1,
  },
}

const LAYER_LABELS = {
  1: { label: 'Year 1', meta: 'Foundation' },
  2: { label: 'Year 2', meta: 'Core fundamentals' },
  3: { label: 'Year 3', meta: 'Intermediate & systems' },
  4: { label: 'Year 4', meta: 'Advanced & capstone' },
}

const PROGRAM_TABS = [
  { id: 'cs', label: 'CS' },
  { id: 'it', label: 'IT' },
  { id: 'ce', label: 'CE' },
  { id: 'math', label: 'Math' },
]

const coursesByCode = computed(() => {
  const m = new Map()
  for (const c of graphData.courses) m.set(c.code, c)
  return m
})

function rawProgramYear(c, prog) {
  if (prog === 'cs') return c.csYear
  if (prog === 'it') return c.itYear
  if (prog === 'ce') return c.ceYear
  if (prog === 'math') return c.mathYear
  return null
}

function inferElectiveYear(c, prog, seen = new Set()) {
  const hinted = ELECTIVE_YEAR_HINTS[prog]?.[c.code]
  if (hinted != null) return hinted
  if (seen.has(c.code)) return 3
  seen.add(c.code)
  if (c.standing === 'Senior') return 4
  let best = 3
  const num = parseInt(c.code.split(' ')[1] ?? '', 10)
  if (c.standing !== 'Junior' && num >= 4000) best = 4
  for (const e of graphData.edges) {
    if (e.target === c.code) {
      const src = coursesByCode.value.get(e.source)
      if (!src) continue
      const sy = rawProgramYear(src, prog)
      if (sy == null) continue
      const srcLayer = sy <= 4 ? sy : inferElectiveYear(src, prog, seen)
      if (srcLayer > best) best = srcLayer
    }
  }
  return Math.min(4, best)
}

function courseLayerInfo(c, prog) {
  const raw = rawProgramYear(c, prog)
  if (raw == null) return null
  if (raw <= 4) return { layer: raw, isElective: false }
  return { layer: inferElectiveYear(c, prog), isElective: true }
}

const visibleCourses = computed(() => {
  const out = []
  for (const c of graphData.courses) {
    const info = courseLayerInfo(c, program.value)
    if (!info) continue
    if (info.isElective && !showElectives.value) continue
    out.push({ ...c, layer: info.layer, isElective: info.isElective })
  }
  return out
})

const visibleCodeSet = computed(() => new Set(visibleCourses.value.map((c) => c.code)))

const visibleEdges = computed(() => {
  const set = visibleCodeSet.value
  return graphData.edges.filter((e) => set.has(e.source) && set.has(e.target))
})

// Compute rounded orthogonal SVG path from a list of { x, y } points
function roundedPath(points, radius = 6) {
  if (points.length < 2) return ''
  // Remove redundant collinear/duplicate points
  const pts = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const prev = pts[pts.length - 1]
    const cur = points[i]
    if (Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) continue
    pts.push(cur)
  }
  const clean = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const a = clean[clean.length - 1]
    const b = pts[i]
    const c = pts[i + 1]
    const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5
    const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5
    if (sameX || sameY) continue
    clean.push(b)
  }
  clean.push(pts[pts.length - 1])
  if (clean.length < 2) return ''

  let d = `M ${clean[0].x} ${clean[0].y}`
  for (let i = 1; i < clean.length - 1; i++) {
    const p0 = clean[i - 1]
    const p1 = clean[i]
    const p2 = clean[i + 1]
    const v1x = p1.x - p0.x
    const v1y = p1.y - p0.y
    const v2x = p2.x - p1.x
    const v2y = p2.y - p1.y
    const len1 = Math.hypot(v1x, v1y)
    const len2 = Math.hypot(v2x, v2y)
    const r = Math.min(radius, len1 / 2, len2 / 2)
    const sx = p1.x - (v1x / len1) * r
    const sy = p1.y - (v1y / len1) * r
    const ex = p1.x + (v2x / len2) * r
    const ey = p1.y + (v2y / len2) * r
    d += ` L ${sx} ${sy} Q ${p1.x} ${p1.y} ${ex} ${ey}`
  }
  const last = clean[clean.length - 1]
  d += ` L ${last.x} ${last.y}`
  return d
}

// Compute complete 4-layer forest layout (electives slot inside their natural year frame)
const layout = computed(() => {
  const courses = visibleCourses.value
  const edges = visibleEdges.value
  const hints = COLUMN_HINTS[program.value] ?? {}
  const layerIds = [1, 2, 3, 4]

  // Group courses by year layer, keeping core and electives separated
  // so toggling electives never shifts core column positions horizontally.
  const byLayerCore = new Map()
  const byLayerElect = new Map()
  for (const id of layerIds) {
    byLayerCore.set(id, [])
    byLayerElect.set(id, [])
  }
  for (const c of courses) {
    if (!byLayerCore.has(c.layer)) continue
    if (c.isElective) byLayerElect.get(c.layer).push(c)
    else byLayerCore.get(c.layer).push(c)
  }

  const layerSubrows = new Map()
  let coreMaxCols = 0

  const relaxSubrows = (items, inSet) => {
    const depth = new Map()
    for (const c of items) depth.set(c.code, 0)
    for (let iter = 0; iter < items.length + 1; iter++) {
      let changed = false
      for (const e of edges) {
        if (inSet.has(e.source) && inSet.has(e.target)) {
          const next = (depth.get(e.source) ?? 0) + 1
          if (next > (depth.get(e.target) ?? 0)) {
            depth.set(e.target, next)
            changed = true
          }
        }
      }
      if (!changed) break
    }
    const rowMap = new Map()
    for (const c of items) {
      const d = depth.get(c.code) ?? 0
      if (!rowMap.has(d)) rowMap.set(d, [])
      rowMap.get(d).push(c)
    }
    return Array.from(rowMap.keys())
      .sort((a, b) => a - b)
      .map((d) =>
        rowMap.get(d).sort((a, b) => {
          const ha = hints[a.code] ?? 99
          const hb = hints[b.code] ?? 99
          if (ha !== hb) return ha - hb
          return a.code.localeCompare(b.code)
        }),
      )
  }

  // First pass: lay out core courses in Years 1-4 to lock coreMaxCols
  for (const id of layerIds) {
    const coreItems = byLayerCore.get(id)
    const coreSet = new Set(coreItems.map((c) => c.code))
    const rows = []
    for (const rowItems of relaxSubrows(coreItems, coreSet)) {
      const placed = []
      const used = new Set()
      for (const c of rowItems) {
        let col = hints[c.code]
        if (col == null) {
          col = 0
          while (used.has(col)) col++
        } else if (used.has(col)) {
          let offset = 1
          while (used.has(col + offset) && (col - offset < 0 || used.has(col - offset))) offset++
          if (col - offset >= 0 && !used.has(col - offset)) col = col - offset
          else col = col + offset
        }
        used.add(col)
        if (col + 1 > coreMaxCols) coreMaxCols = col + 1
        placed.push({ course: c, col })
      }
      placed.sort((a, b) => a.col - b.col)
      rows.push(placed)
    }
    layerSubrows.set(id, rows)
  }

  const gridCols = Math.max(coreMaxCols, 4)

  // Second pass: append elective subrows inside each year frame, wrapped to gridCols
  for (const id of layerIds) {
    const electItems = byLayerElect.get(id)
    if (electItems.length === 0) continue
    const electSet = new Set(electItems.map((c) => c.code))
    const rows = layerSubrows.get(id)
    for (const rowItems of relaxSubrows(electItems, electSet)) {
      const hasIncoming = new Set(
        edges.filter((e) => !electSet.has(e.source) && electSet.has(e.target)).map((e) => e.target),
      )
      const priority = rowItems.filter((c) => hasIncoming.has(c.code))
      const rest = rowItems.filter((c) => !hasIncoming.has(c.code))

      const firstPlaced = []
      const usedFirst = new Set()
      for (const c of priority) {
        let col = Math.min(gridCols - 1, Math.max(0, hints[c.code] ?? 0))
        if (usedFirst.has(col)) {
          let offset = 1
          while (usedFirst.has(col + offset) && (col - offset < 0 || usedFirst.has(col - offset))) offset++
          if (col + offset < gridCols && !usedFirst.has(col + offset)) col = col + offset
          else if (col - offset >= 0 && !usedFirst.has(col - offset)) col = col - offset
        }
        if (col < gridCols && !usedFirst.has(col)) {
          usedFirst.add(col)
          firstPlaced.push({ course: c, col })
        } else {
          rest.unshift(c)
        }
      }
      const remaining = []
      for (const c of rest) {
        let slot = hints[c.code]
        if (slot != null && slot >= 0 && slot < gridCols && !usedFirst.has(slot)) {
          usedFirst.add(slot)
          firstPlaced.push({ course: c, col: slot })
          continue
        }
        let open = -1
        for (let col = 0; col < gridCols; col++) {
          if (!usedFirst.has(col)) {
            open = col
            break
          }
        }
        if (open !== -1) {
          usedFirst.add(open)
          firstPlaced.push({ course: c, col: open })
        } else {
          remaining.push(c)
        }
      }
      firstPlaced.sort((a, b) => a.col - b.col)
      rows.push(firstPlaced)

      for (let i = 0; i < remaining.length; i += gridCols) {
        const chunk = remaining.slice(i, i + gridCols)
        rows.push(chunk.map((course, col) => ({ course, col })))
      }
    }
  }
  const contentW = gridCols * NODE_W + (gridCols - 1) * COL_GAP
  const frameW = contentW + FRAME_PAD_X * 2
  const totalW = STAGE_LEFT + frameW + CANVAS_PAD

  // Compute Y coordinates for every layer frame & node
  const frames = []
  const nodes = []
  const nodeMap = new Map()
  let yCursor = CANVAS_PAD
  let globalRow = 0
  const rowBounds = []

  for (const id of layerIds) {
    const rows = layerSubrows.get(id)
    if (rows.length === 0) continue

    const frameY = yCursor
    let innerY = frameY + FRAME_PAD_TOP

    rows.forEach((placedRow, rowIdx) => {
      const rIdx = globalRow++
      rowBounds.push({ top: innerY, bottom: innerY + NODE_H })

      for (const { course, col } of placedRow) {
        const x = STAGE_LEFT + FRAME_PAD_X + col * (NODE_W + COL_GAP)
        const y = innerY
        const node = {
          ...course,
          x,
          y,
          w: NODE_W,
          h: NODE_H,
          cx: x + NODE_W / 2,
          col,
          rowIdx: rIdx,
        }
        nodes.push(node)
        nodeMap.set(course.code, node)
      }

      innerY += NODE_H
      if (rowIdx < rows.length - 1) innerY += SUBROW_GAP
    })

    const frameH = innerY - frameY + FRAME_PAD_BOTTOM
    const info = LAYER_LABELS[id] ?? { label: `Year ${id}`, meta: '' }
    const count = byLayerCore.get(id).length + byLayerElect.get(id).length
    frames.push({
      id,
      label: info.label,
      meta: `${count} course${count === 1 ? '' : 's'}`,
      x: STAGE_LEFT,
      y: frameY,
      w: frameW,
      h: frameH,
    })

    yCursor = frameY + frameH + LAYER_GAP
  }

  const totalH = yCursor - LAYER_GAP + CANVAS_PAD

  // Precompute column gutter X coordinates (midway between adjacent columns + outer margins)
  const gutterX = (g) => {
    if (g < 0) return STAGE_LEFT + FRAME_PAD_X / 2
    if (g >= gridCols - 1) return STAGE_LEFT + FRAME_PAD_X + contentW + FRAME_PAD_X / 2
    return STAGE_LEFT + FRAME_PAD_X + g * (NODE_W + COL_GAP) + NODE_W + COL_GAP / 2
  }

  // Spread outgoing/incoming ports slightly when multiple edges attach to same node
  const outBySrc = new Map()
  const inByDst = new Map()
  for (const e of edges) {
    if (!outBySrc.has(e.source)) outBySrc.set(e.source, [])
    outBySrc.get(e.source).push(e)
    if (!inByDst.has(e.target)) inByDst.set(e.target, [])
    inByDst.get(e.target).push(e)
  }
  for (const list of outBySrc.values()) {
    list.sort((a, b) => (nodeMap.get(a.target)?.cx ?? 0) - (nodeMap.get(b.target)?.cx ?? 0))
  }
  for (const list of inByDst.values()) {
    list.sort((a, b) => (nodeMap.get(a.source)?.cx ?? 0) - (nodeMap.get(b.source)?.cx ?? 0))
  }

  const portOffset = (list, edge) => {
    const n = list.length
    if (n <= 1) return 0
    const idx = list.indexOf(edge)
    const span = Math.min(NODE_W * 0.56, (n - 1) * 20)
    return -span / 2 + (span * idx) / (n - 1)
  }

  // Helper: does any node strictly between rowA and rowB block vertical line x?
  const isBlocked = (x, rowA, rowB) => {
    const lo = Math.min(rowA, rowB)
    const hi = Math.max(rowA, rowB)
    for (const n of nodes) {
      if (n.rowIdx > lo && n.rowIdx < hi) {
        if (x > n.x - 6 && x < n.x + n.w + 6) return true
      }
    }
    return false
  }

  // Track lane usage for horizontal channels and vertical gutters to avoid overlap
  // Keep horizontal lanes strictly clamped inside the row gap so lines never cross a node box
  const channelUsage = new Map()
  const nextChannelOffset = (key, maxSpan = 10) => {
    const count = channelUsage.get(key) ?? 0
    channelUsage.set(key, count + 1)
    if (count === 0) return 0
    const raw = Math.ceil(count / 2) * 3.5
    const clamped = raw <= maxSpan ? raw : (raw % maxSpan)
    return count % 2 === 1 ? -clamped : clamped
  }

  const gutterUsage = new Map()
  const nextGutterOffset = (gIdx) => {
    const count = gutterUsage.get(gIdx) ?? 0
    gutterUsage.set(gIdx, count + 1)
    if (count === 0) return 0
    const raw = Math.ceil(count / 2) * 3.5
    const clamped = raw <= 7 ? raw : (raw % 7)
    return count % 2 === 1 ? -clamped : clamped
  }

  // Route each edge cleanly top-to-bottom
  const routedEdges = []
  // Route short/direct edges first, then longer bypass edges
  const sortedEdges = [...edges].sort((a, b) => {
    const sa = nodeMap.get(a.source)
    const ta = nodeMap.get(a.target)
    const sb = nodeMap.get(b.source)
    const tb = nodeMap.get(b.target)
    return Math.abs(ta.rowIdx - sa.rowIdx) - Math.abs(tb.rowIdx - sb.rowIdx)
  })

  for (const e of sortedEdges) {
    const src = nodeMap.get(e.source)
    const dst = nodeMap.get(e.target)
    if (!src || !dst) continue

    const sx = src.cx + portOffset(outBySrc.get(e.source), e)
    const sy = src.y + src.h
    const tx = dst.cx + portOffset(inByDst.get(e.target), e)
    const ty = dst.y

    const srcRowBelowTop = rowBounds[src.rowIdx + 1]?.top ?? sy + SUBROW_GAP
    const dstRowAboveBottom = rowBounds[dst.rowIdx - 1]?.bottom ?? ty - SUBROW_GAP
    const exitMidBase = (sy + srcRowBelowTop) / 2
    const entryMidBase = (dstRowAboveBottom + ty) / 2

    const exitMax = Math.max(4, Math.floor((srcRowBelowTop - sy) / 2) - 6)
    const entryMax = Math.max(4, Math.floor((ty - dstRowAboveBottom) / 2) - 6)

    let pts
    if (dst.rowIdx === src.rowIdx + 1) {
      // Adjacent rows: crisp single step
      if (Math.abs(sx - tx) < 1) {
        pts = [{ x: sx, y: sy }, { x: tx, y: ty }]
      } else {
        const midY = exitMidBase + nextChannelOffset(`r:${src.rowIdx}`, exitMax)
        pts = [
          { x: sx, y: sy },
          { x: sx, y: midY },
          { x: tx, y: midY },
          { x: tx, y: ty },
        ]
      }
    } else if (dst.rowIdx > src.rowIdx + 1 && !isBlocked(tx, src.rowIdx, dst.rowIdx) && Math.abs(sx - tx) < NODE_W * 0.65 && !isBlocked(sx, src.rowIdx, dst.rowIdx)) {
      // Multi-row straight clear drop
      const midY = exitMidBase + nextChannelOffset(`r:${src.rowIdx}`, exitMax)
      pts = [
        { x: sx, y: sy },
        { x: sx, y: midY },
        { x: tx, y: midY },
        { x: tx, y: ty },
      ]
    } else if (dst.rowIdx > src.rowIdx) {
      // Multi-row edge: route down an unobstructed column gutter!
      const candidateGutters = []
      const minCol = Math.min(src.col, dst.col)
      const maxCol = Math.max(src.col, dst.col)
      // Prefer gutters nearest the midpoint between source and target columns
      for (let g = -1; g < gridCols; g++) {
        candidateGutters.push(g)
      }
      candidateGutters.sort((a, b) => {
        const mid = (src.col + dst.col) / 2 - 0.5
        const inSpanA = a >= minCol - 1 && a <= maxCol ? 0 : 1
        const inSpanB = b >= minCol - 1 && b <= maxCol ? 0 : 1
        if (inSpanA !== inSpanB) return inSpanA - inSpanB
        return Math.abs(a - mid) - Math.abs(b - mid)
      })
      const gIdx = candidateGutters[0]
      const gx = gutterX(gIdx) + nextGutterOffset(gIdx)
      const yExit = exitMidBase + nextChannelOffset(`r:${src.rowIdx}`, exitMax)
      const yEntry = entryMidBase + nextChannelOffset(`e:${dst.rowIdx}`, entryMax)
      pts = [
        { x: sx, y: sy },
        { x: sx, y: yExit },
        { x: gx, y: yExit },
        { x: gx, y: yEntry },
        { x: tx, y: yEntry },
        { x: tx, y: ty },
      ]
    } else {
      // Same row (rare fallback — e.g. if a coreq shares a row)
      const yLoop = src.y + src.h + 16
      pts = [
        { x: sx, y: sy },
        { x: sx, y: yLoop },
        { x: tx, y: yLoop },
        { x: tx, y: ty },
      ]
    }

    routedEdges.push({
      ...e,
      d: roundedPath(pts, 6),
    })
  }

  return {
    frames,
    nodes,
    nodeMap,
    edges: routedEdges,
    width: totalW,
    height: totalH,
  }
})

// Highlight full ancestor (prerequisites) and descendant (unlocks) subtree on hover or select
const activeCode = computed(() => hoveredCode.value ?? selectedCode.value)

const relatedSet = computed(() => {
  const focus = activeCode.value
  if (!focus) return null
  const nodes = new Set([focus])
  const edgeIds = new Set()
  const edges = visibleEdges.value

  // Walk ancestors (upstream prerequisites)
  const upStack = [focus]
  const seenUp = new Set([focus])
  while (upStack.length > 0) {
    const cur = upStack.pop()
    for (const e of edges) {
      if (e.target === cur) {
        edgeIds.add(e.id)
        nodes.add(e.source)
        if (!seenUp.has(e.source)) {
          seenUp.add(e.source)
          upStack.push(e.source)
        }
      }
    }
  }

  // Walk descendants (downstream unlocked courses)
  const downStack = [focus]
  const seenDown = new Set([focus])
  while (downStack.length > 0) {
    const cur = downStack.pop()
    for (const e of edges) {
      if (e.source === cur) {
        edgeIds.add(e.id)
        nodes.add(e.target)
        if (!seenDown.has(e.target)) {
          seenDown.add(e.target)
          downStack.push(e.target)
        }
      }
    }
  }

  return { nodes, edgeIds }
})

const selectedCourse = computed(() => {
  if (!selectedCode.value) return null
  return coursesByCode.value.get(selectedCode.value) ?? null
})

const programCodeSet = computed(
  () => new Set(graphData.courses.filter((c) => rawProgramYear(c, program.value) != null).map((c) => c.code)),
)

const selectedIncoming = computed(() => {
  if (!selectedCode.value) return []
  const allowed = programCodeSet.value
  return graphData.edges
    .filter((e) => e.target === selectedCode.value && allowed.has(e.source))
    .map((e) => ({ ...e, course: coursesByCode.value.get(e.source) }))
    .filter((e) => e.course)
})

const selectedOutgoing = computed(() => {
  if (!selectedCode.value) return []
  const allowed = programCodeSet.value
  return graphData.edges
    .filter((e) => e.source === selectedCode.value && allowed.has(e.target))
    .map((e) => ({ ...e, course: coursesByCode.value.get(e.target) }))
    .filter((e) => e.course)
})

function selectNode(code) {
  const c = coursesByCode.value.get(code)
  if (!c || !programCodeSet.value.has(code)) return
  if (!visibleCodeSet.value.has(code)) {
    const info = courseLayerInfo(c, program.value)
    if (info?.isElective) showElectives.value = true
  }
  selectedCode.value = code
  inspectorOpen.value = true
}

function clearSelection() {
  selectedCode.value = null
  inspectorOpen.value = false
}

function closeInspector() {
  inspectorOpen.value = false
  selectedCode.value = null
}

function fitToWidth() {
  const el = viewportRef.value
  if (!el) return
  const avail = el.clientWidth - 24
  if (avail <= 0) return
  const ratio = Math.min(1.0, Math.max(0.45, avail / layout.value.width))
  zoom.value = Math.round(ratio * 100) / 100
}

function adjustZoom(delta) {
  zoom.value = Math.round(Math.min(1.4, Math.max(0.45, zoom.value + delta)) * 100) / 100
}

function edgeClass(e) {
  const rel = relatedSet.value
  const classes = ['cm-edge']
  if (e.kind !== 'req') classes.push('is-dashed')
  if (rel) {
    if (rel.edgeIds.has(e.id)) classes.push('is-highlighted')
    else classes.push('is-dimmed')
  }
  return classes
}

function nodeClass(n) {
  const rel = relatedSet.value
  const classes = ['cm-node']
  if (n.code === selectedCode.value) classes.push('is-selected')
  if (n.code === hoveredCode.value) classes.push('is-hovered')
  if (n.isElective) classes.push('is-elective')
  if (rel && !rel.nodes.has(n.code)) classes.push('is-dimmed')
  return classes
}

function yearLabel(c) {
  const labels = []
  if (c.csYear) labels.push(c.csYear <= 4 ? `CS Y${c.csYear}` : `CS Elect (Y${inferElectiveYear(c, 'cs')})`)
  if (c.itYear) labels.push(c.itYear <= 4 ? `IT Y${c.itYear}` : `IT Elect (Y${inferElectiveYear(c, 'it')})`)
  if (c.ceYear) labels.push(c.ceYear <= 4 ? `CE Y${c.ceYear}` : `CE Elect (Y${inferElectiveYear(c, 'ce')})`)
  if (c.mathYear) labels.push(c.mathYear <= 4 ? `Math Y${c.mathYear}` : `Math Elect (Y${inferElectiveYear(c, 'math')})`)
  return labels.join(' · ') || '—'
}

function onKeyDown(ev) {
  if (ev.key === 'Escape') {
    selectedCode.value = null
    hoveredCode.value = null
    inspectorOpen.value = false
  }
}

function isElectiveInView(code) {
  const c = coursesByCode.value.get(code)
  if (!c) return false
  return Boolean(courseLayerInfo(c, program.value)?.isElective)
}

function syncProgramFromHash() {
  const hash = window.location.hash.replace('#', '').toLowerCase()
  if (PROGRAM_TABS.some((t) => t.id === hash) && program.value !== hash) {
    program.value = hash
  }
}

watch(program, () => {
  selectedCode.value = null
  hoveredCode.value = null
  inspectorOpen.value = false
  if (typeof window !== 'undefined' && window.location.hash !== `#${program.value}`) {
    window.history.replaceState(null, '', `#${program.value}`)
  }
  requestAnimationFrame(() => fitToWidth())
})

watch(showElectives, () => {
  if (selectedCode.value && !visibleCodeSet.value.has(selectedCode.value)) {
    selectedCode.value = null
    inspectorOpen.value = false
  }
  requestAnimationFrame(() => fitToWidth())
})

onMounted(() => {
  syncProgramFromHash()
  fitToWidth()
  window.addEventListener('resize', fitToWidth)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('hashchange', syncProgramFromHash)
})

onUnmounted(() => {
  window.removeEventListener('resize', fitToWidth)
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('hashchange', syncProgramFromHash)
})
</script>

<template>
  <div class="cm-shell">
    <div class="cm-workspace">
      <div class="cm-canvas-wrap">
        <div class="cm-controls">
          <div class="cm-controls-left">
            <div class="cm-tabs" role="tablist" aria-label="Program">
              <button
                v-for="tab in PROGRAM_TABS"
                :key="tab.id"
                type="button"
                role="tab"
                :aria-selected="program === tab.id"
                :class="['cm-tab', { 'is-active': program === tab.id }]"
                @click="program = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>
            <button
              type="button"
              class="cm-tab cm-elect-toggle"
              :aria-pressed="showElectives"
              :class="{ 'is-active': showElectives }"
              title="Show or hide major electives inside their year"
              @click="showElectives = !showElectives"
            >
              {{ showElectives ? '− Electives' : '+ Electives' }}
            </button>
          </div>

          <div class="cm-zoom">
            <button type="button" class="cm-btn" aria-label="Zoom out" @click="adjustZoom(-0.1)">−</button>
            <button type="button" class="cm-btn" title="Fit to width" @click="fitToWidth">{{ Math.round(zoom * 100) }}%</button>
            <button type="button" class="cm-btn" aria-label="Zoom in" @click="adjustZoom(0.1)">+</button>
          </div>
        </div>

        <div
          ref="viewportRef"
          class="cm-canvas"
          @click.self="clearSelection"
        >
          <div
            class="cm-stage-sizer"
            :style="{
              width: `${Math.ceil(layout.width * zoom)}px`,
              height: `${Math.ceil(layout.height * zoom)}px`,
            }"
            @click.self="clearSelection"
          >
            <div
              class="cm-stage"
              :style="{
                width: `${layout.width}px`,
                height: `${layout.height}px`,
                transform: `scale(${zoom})`,
              }"
              @click.self="clearSelection"
            >
              <!-- Year Layer Frames -->
              <div
                v-for="frame in layout.frames"
                :key="frame.id"
                class="cm-frame"
                :style="{
                  left: `${frame.x}px`,
                  top: `${frame.y}px`,
                  width: `${frame.w}px`,
                  height: `${frame.h}px`,
                }"
              >
                <div class="cm-frame-header">
                  <span class="cm-frame-label">{{ frame.label }}</span>
                </div>
              </div>

              <!-- Dependency Connectors (orthogonal smoothstep SVG) -->
              <svg
                class="cm-edges"
                :width="layout.width"
                :height="layout.height"
                :viewBox="`0 0 ${layout.width} ${layout.height}`"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="cm-arrow"
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" class="cm-arrow-head" />
                  </marker>
                  <marker
                    id="cm-arrow-hi"
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" class="cm-arrow-head is-hi" />
                  </marker>
                </defs>
                <path
                  v-for="e in layout.edges"
                  :key="e.id"
                  :d="e.d"
                  :class="edgeClass(e)"
                  :marker-end="relatedSet && relatedSet.edgeIds.has(e.id) ? 'url(#cm-arrow-hi)' : 'url(#cm-arrow)'"
                />
              </svg>

              <!-- Course Nodes -->
              <button
                v-for="n in layout.nodes"
                :key="n.code"
                type="button"
                :class="nodeClass(n)"
                :style="{
                  left: `${n.x}px`,
                  top: `${n.y}px`,
                  width: `${n.w}px`,
                  height: `${n.h}px`,
                }"
                :title="`${n.code} — ${n.name}`"
                @mouseenter="hoveredCode = n.code"
                @mouseleave="hoveredCode = null"
                @focus="hoveredCode = n.code"
                @blur="hoveredCode = null"
                @click="selectNode(n.code)"
              >
                <div class="cm-node-top">
                  <span class="cm-node-code">{{ n.code }}</span>
                  <span v-if="n.hasSyllabus" class="cm-syl-dot" title="Syllabus PDF available" />
                  <span v-else-if="n.standing" class="cm-node-standing">{{ n.standing === 'Senior' ? 'Sr' : 'Jr' }}</span>
                </div>
                <div class="cm-node-name">{{ n.name }}</div>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Compact Right Inspector -->
      <aside v-if="inspectorOpen && selectedCourse" class="cm-inspector" aria-label="Course details">
        <div class="cm-inspector-body">
          <div class="cm-inspector-top">
            <span class="cm-inspector-code">{{ selectedCourse.code }}</span>
            <div class="cm-inspector-actions">
              <a
                class="cm-icon-link"
                :href="withBase(selectedCourse.href)"
                title="Open course page"
                aria-label="Open course page"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
              <button
                type="button"
                class="cm-icon-btn"
                title="Close"
                aria-label="Close"
                @click="closeInspector"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>
          <div class="cm-inspector-title">{{ selectedCourse.name }}</div>

          <dl class="cm-details">
            <div class="cm-detail-row">
              <dt>Program</dt>
              <dd class="mono">{{ yearLabel(selectedCourse) }}</dd>
            </div>
            <div class="cm-detail-row">
              <dt>Syllabus</dt>
              <dd class="mono">
                {{ selectedCourse.hasSyllabus ? `Yes (${selectedCourse.syllabusCount} PDF${selectedCourse.syllabusCount === 1 ? '' : 's'})` : 'None' }}
              </dd>
            </div>
            <div class="cm-detail-row">
              <dt>Difficulty</dt>
              <dd class="mono">{{ selectedCourse.difficulty }}</dd>
            </div>
            <div class="cm-detail-row">
              <dt>Prereq</dt>
              <dd>{{ selectedCourse.prerequisitesRaw }}</dd>
            </div>
            <div v-if="selectedCourse.corequisitesRaw" class="cm-detail-row">
              <dt>Coreq</dt>
              <dd>{{ selectedCourse.corequisitesRaw }}</dd>
            </div>
            <div v-if="selectedCourse.antirequisitesRaw" class="cm-detail-row">
              <dt>Antireq</dt>
              <dd>{{ selectedCourse.antirequisitesRaw }}</dd>
            </div>
          </dl>

          <div v-if="selectedIncoming.length > 0" class="cm-section">
            <div class="cm-section-label">Prerequisites ({{ selectedIncoming.length }})</div>
            <ul class="cm-link-list">
              <li v-for="e in selectedIncoming" :key="e.id">
                <button type="button" class="cm-link-row" @click="selectNode(e.course.code)">
                  <span class="cm-link-code">{{ e.course.code }}</span>
                  <span class="cm-link-name">{{ e.course.name }}</span>
                  <span class="cm-link-kind">{{ e.kind === 'req' ? 'req' : e.kind }}</span>
                </button>
              </li>
            </ul>
          </div>

          <div v-if="selectedOutgoing.length > 0" class="cm-section">
            <div class="cm-section-label">Unlocks ({{ selectedOutgoing.length }})</div>
            <ul class="cm-link-list">
              <li v-for="e in selectedOutgoing" :key="e.id">
                <button type="button" class="cm-link-row" @click="selectNode(e.course.code)">
                  <span class="cm-link-code">{{ e.course.code }}</span>
                  <span class="cm-link-name">{{ e.course.name }}</span>
                  <span class="cm-link-kind">{{ isElectiveInView(e.course.code) ? 'elect' : (e.kind === 'req' ? 'req' : e.kind) }}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.cm-shell {
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--vp-nav-height));
  min-height: 540px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
}

.cm-canvas-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
}

.cm-controls {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  z-index: 15;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  pointer-events: none;
}

.cm-controls-left {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  pointer-events: auto;
}

.cm-controls .cm-zoom {
  pointer-events: auto;
}

.cm-tabs {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  overflow: hidden;
}

.cm-elect-toggle {
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
}

.cm-elect-toggle.is-active {
  border-style: dashed;
  border-color: var(--vp-c-brand-1);
}

.cm-tab {
  appearance: none;
  background: transparent;
  border: 0;
  color: var(--vp-c-text-2);
  cursor: pointer;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  padding: 4px 10px;
}

.cm-tab + .cm-tab {
  border-left: 1px solid var(--vp-c-divider);
}

.cm-tab:hover {
  color: var(--vp-c-text-1);
}

.cm-tab.is-active {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.cm-syl-dot {
  display: inline-block;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--vp-c-brand-1);
  opacity: 0.7;
  flex-shrink: 0;
}

.cm-zoom {
  display: inline-flex;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  overflow: hidden;
}

.cm-zoom .cm-btn {
  border: 0;
  border-radius: 0;
}

.cm-zoom .cm-btn + .cm-btn {
  border-left: 1px solid var(--vp-c-divider);
}

.cm-btn {
  appearance: none;
  background: transparent;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  color: var(--vp-c-text-2);
  cursor: pointer;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  padding: 4px 9px;
}

.cm-btn:hover {
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
}

.cm-workspace {
  display: flex;
  flex: 1;
  min-height: 0;
}

.cm-canvas {
  flex: 1;
  min-width: 0;
  overflow: auto;
  padding-top: 32px;
  background-color: var(--vp-c-bg-alt);
  background-image: radial-gradient(rgba(0, 0, 0, 0.055) 1px, transparent 1px);
  background-size: 24px 24px;
}

.dark .cm-canvas {
  background-image: radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px);
}

.cm-stage-sizer {
  position: relative;
  margin: 0 auto;
}

.cm-stage {
  position: relative;
  transform-origin: top left;
}

.cm-frame {
  position: absolute;
  border-left: 1px solid rgba(0, 0, 0, 0.1);
  pointer-events: none;
}

.dark .cm-frame {
  border-left-color: rgba(255, 255, 255, 0.09);
}

.cm-frame-header {
  position: absolute;
  top: 0;
  left: -48px;
  width: 42px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.cm-frame-label {
  font-family: var(--vp-font-family-mono);
  font-size: 10px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  opacity: 0.55;
  letter-spacing: 0.03em;
  white-space: nowrap;
}

.cm-edges {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.cm-edge {
  fill: none;
  stroke: #8f96a3;
  stroke-opacity: 0.72;
  stroke-width: 1.25;
  transition: opacity 120ms ease, stroke 120ms ease;
}

.dark .cm-edge {
  stroke: #5b6474;
  stroke-opacity: 0.85;
}

.cm-edge.is-dashed {
  stroke-dasharray: 4 3;
}

.cm-edge.is-highlighted {
  stroke: var(--vp-c-brand-1);
  stroke-opacity: 1;
  stroke-width: 1.75;
}

.cm-edge.is-dimmed {
  opacity: 0.14;
}

.cm-arrow-head {
  fill: #8f96a3;
  fill-opacity: 0.85;
}

.dark .cm-arrow-head {
  fill: #5b6474;
  fill-opacity: 0.95;
}

.cm-arrow-head.is-hi {
  fill: var(--vp-c-brand-1);
  fill-opacity: 1;
}

.cm-node {
  position: absolute;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding: 0 11px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  text-align: left;
  cursor: pointer;
  transition: opacity 120ms ease, border-color 120ms ease, background 120ms ease;
}

.cm-node:hover,
.cm-node.is-hovered {
  border-color: var(--vp-c-brand-1);
}

.cm-node.is-selected {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.cm-node.is-elective {
  border-style: dashed;
}

.cm-node.is-dimmed {
  opacity: 0.24;
}

.cm-node-top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.cm-node-code {
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  white-space: nowrap;
}

.cm-node-standing {
  font-family: var(--vp-font-family-mono);
  font-size: 9px;
  color: var(--vp-c-text-2);
}

.cm-node-name {
  width: 100%;
  margin-top: 2px;
  font-size: 11px;
  line-height: 1.25;
  color: var(--vp-c-text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Inspector */
.cm-inspector {
  width: 280px;
  flex-shrink: 0;
  border-left: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.cm-inspector-body {
  padding: 12px 14px;
}

.cm-inspector-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cm-inspector-code {
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  color: var(--vp-c-text-2);
}

.cm-inspector-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.cm-icon-link,
.cm-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--vp-c-text-2);
  cursor: pointer;
  padding: 0;
}

.cm-icon-link {
  color: var(--vp-c-brand-1);
}

.dark .cm-icon-link {
  color: #7dd3fc;
}

.cm-icon-link:hover {
  background: var(--vp-c-bg-soft);
}

.dark .cm-icon-link:hover {
  color: #bae6fd;
}

.cm-icon-btn:hover {
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
}

.cm-inspector-title {
  margin-top: 2px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--vp-c-text-1);
}

.cm-details {
  margin: 12px 0 0;
  border-top: 1px solid var(--vp-c-divider);
}

.cm-detail-row {
  display: grid;
  grid-template-columns: 64px 1fr;
  gap: 8px;
  padding: 7px 0;
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 11px;
}

.cm-detail-row dt {
  color: var(--vp-c-text-2);
}

.cm-detail-row dd {
  margin: 0;
  color: var(--vp-c-text-1);
  word-break: break-word;
}

.mono {
  font-family: var(--vp-font-family-mono);
}

.cm-section {
  margin-top: 14px;
}

.cm-section-label {
  margin-bottom: 6px;
  font-family: var(--vp-font-family-mono);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--vp-c-text-2);
}

.cm-link-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--vp-c-divider);
}

.cm-link-row {
  width: 100%;
  display: grid;
  grid-template-columns: 66px 1fr auto;
  gap: 6px;
  align-items: center;
  appearance: none;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 6px 0;
  text-align: left;
  cursor: pointer;
  font-size: 11px;
  color: var(--vp-c-text-1);
}

.cm-link-row:hover .cm-link-name {
  color: var(--vp-c-brand-1);
}

.cm-link-code {
  font-family: var(--vp-font-family-mono);
  font-size: 10px;
  color: var(--vp-c-text-2);
  white-space: nowrap;
}

.cm-link-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cm-link-kind {
  font-family: var(--vp-font-family-mono);
  font-size: 9px;
  color: var(--vp-c-text-2);
}

@media (max-width: 900px) {
  .cm-inspector {
    position: fixed;
    top: var(--vp-nav-height);
    right: 0;
    bottom: 0;
    z-index: 30;
    width: min(300px, 88vw);
  }
}

@media (max-width: 520px) {
  .cm-canvas {
    padding-top: 68px;
  }
}
</style>
