import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { platform, release } from 'node:os'
import { launch } from 'chrome-launcher'
import lighthouse from 'lighthouse'
import desktopConfig from 'lighthouse/core/config/desktop-config.js'
import { preview } from 'vite'

const reports = resolve(process.env.KURIO_AUDIT_DIR ?? 'lighthouse-reports')
const categories = ['performance', 'accessibility', 'best-practices', 'seo']
const pages = { inicio: '/', detalhe: '/nft/emerald-ape-042' }
const metrics = ['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time']
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]

await mkdir(reports, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4180, strictPort: true } })
let chrome
try {
  chrome = await launch({ chromeFlags: ['--headless=new'] })
  const summary = { date: new Date().toISOString(), node: process.version, os: `${platform()} ${release()}`, runs: [] }

  for (const [page, path] of Object.entries(pages)) {
    for (const profile of ['mobile', 'desktop']) {
      const samples = []
      for (let run = 1; run <= 3; run++) {
        const result = await lighthouse(
          `http://127.0.0.1:4180${path}`,
          { port: chrome.port, output: ['html', 'json'], logLevel: 'error', onlyCategories: categories },
          profile === 'desktop' ? desktopConfig : undefined,
        )
        const { lhr, report } = result
        const files = Array.isArray(report) ? report : [report]
        const name = `${page}-${profile}-${run}`
        await writeFile(resolve(reports, `${name}.html`), files[0])
        await writeFile(resolve(reports, `${name}.json`), files[1])
        if (lhr.runtimeError) throw new Error(lhr.runtimeError.message)
        summary.lighthouse = lhr.lighthouseVersion
        summary.browser = lhr.environment.hostUserAgent
        const scores = Object.fromEntries(categories.map((key) => [key, lhr.categories[key].score * 100]))
        const measures = Object.fromEntries(metrics.map((key) => [key, lhr.audits[key].numericValue]))
        samples.push({ ...scores, ...measures })
        console.log(name, scores)
      }
      summary.runs.push({ page, profile, medians: Object.fromEntries([...categories, ...metrics].map((key) => [key, median(samples.map((sample) => sample[key]))])) })
      await writeFile(resolve(reports, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
    }
  }
} finally {
  await chrome?.kill()
  await new Promise((done) => server.httpServer.close(done))
}
