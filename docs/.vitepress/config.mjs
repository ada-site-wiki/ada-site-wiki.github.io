import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'

function courseGroups() {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../courses')
  const groups = {
    CSCI: [],
    INFT: [],
    SITE: [],
    ENCE: [],
    ELNG: [],
    'MATH & PHYS': [],
    OTHER: [],
  }
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'index.md').sort()) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8')
    if (!raw.includes('/syllabi/')) continue
    const slug = file.slice(0, -3)
    const dept = slug.split('-')[0].toUpperCase()
    const match = raw.match(/^title:\s*"([^"]+)"/m)
    const full = match ? match[1] : slug.replace('-', ' ').toUpperCase()
    const [code, ...rest] = full.split(' — ')
    const shortName = rest.join(' — ')
    const text = shortName ? `${code} ${shortName}` : code
    const item = { text, link: `/courses/${slug}` }
    if (dept === 'CSCI') groups.CSCI.push(item)
    else if (dept === 'INFT') groups.INFT.push(item)
    else if (dept === 'SITE') groups.SITE.push(item)
    else if (dept === 'ENCE') groups.ENCE.push(item)
    else if (dept === 'ELNG' || dept === 'ECNG') groups.ELNG.push(item)
    else if (dept === 'MATH' || dept === 'PHYS') groups['MATH & PHYS'].push(item)
    else groups.OTHER.push(item)
  }
  return Object.entries(groups).filter(([, items]) => items.length > 0).map(([text, items]) => ({
    text,
    collapsed: false,
    items,
  }))
}

const SITE_URL = 'https://ada-site-wiki.github.io'
const SITE_NAME = 'ADA SITE Wiki'
const SITE_DESCRIPTION =
  'Student-maintained descriptions, syllabi, prerequisites, and difficulty ratings for ADA University SITE courses (CS, IT, CE, Math, EE).'

export default defineConfig({
  lang: 'en-US',
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  cleanUrls: true,
  sitemap: {
    hostname: SITE_URL,
  },
  appearance: true,
  head: [
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: SITE_NAME }],
    ['meta', { property: 'og:locale', content: 'en_US' }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
  ],
  transformPageData(pageData) {
    const cleanPath = pageData.relativePath
      .replace(/((^|\/)index)?\.md$/, '$2')
      .replace(/\/$/, '')
    const canonicalUrl = cleanPath ? `${SITE_URL}/${cleanPath}` : `${SITE_URL}/`
    const title = pageData.frontmatter.title || pageData.title || SITE_NAME
    const description =
      pageData.frontmatter.description ||
      pageData.description ||
      (title !== SITE_NAME
        ? `${title} — ADA University course overview, syllabus, and prerequisites.`
        : SITE_DESCRIPTION)

    pageData.description = description
    pageData.frontmatter.head ??= []
    pageData.frontmatter.head.push(
      ['link', { rel: 'canonical', href: canonicalUrl }],
      ['meta', { property: 'og:url', content: canonicalUrl }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
    )
  },
  themeConfig: {
    nav: [
      { text: 'Home', link: '/' },
      {
        text: 'Majors',
        items: [
          { text: 'BS in Computer Science', link: '/cs/' },
          { text: 'BS in Information Technologies', link: '/it/' },
          { text: 'BS in Computer Engineering', link: '/ce/' },
          { text: 'BS in Mathematics', link: '/math/' },
          { text: 'BS in Electrical & Electronics Engineering', link: '/ee/' },
        ],
      },
      { text: 'Course Map', link: '/map' },
      { text: 'Contributing', link: '/contributing' },
    ],
    sidebar: [
      { text: 'Home', link: '/' },
      { text: 'Course Map', link: '/map' },
      {
        text: 'Programs',
        collapsed: false,
        items: [
          { text: 'BS in Computer Science', link: '/cs/' },
          { text: 'BS in Information Technologies', link: '/it/' },
          { text: 'BS in Computer Engineering', link: '/ce/' },
          { text: 'BS in Mathematics', link: '/math/' },
          { text: 'BS in Electrical & Electronics Engineering', link: '/ee/' },
        ],
      },
      {
        text: 'Courses',
        collapsed: false,
        items: courseGroups(),
      },
      {
        text: 'Meta',
        collapsed: false,
        items: [
          { text: 'Contributing', link: '/contributing' },
          { text: 'Course Template', link: '/template' },
        ],
      },
    ],
    outline: {
      level: [2, 3],
      label: 'On this page',
    },
    search: {
      provider: 'local',
    },
    editLink: {
      pattern: 'https://github.com/ada-site-wiki/ada-site-wiki.github.io/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },
    footer: {
      message: 'Student-maintained wiki for ADA University SITE.',
    },
  },
})
