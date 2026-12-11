import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = await readFile(resolve(root, 'src/data/directory.ts'), 'utf8')

const urls = Array.from(new Set((source.match(/https?:\/\/[^'\s]+/g) ?? []).map((u) => u.replace(/['\s].*$/, ''))))
console.log('检查站点数量:', urls.length)

const ok = []
const failed = []

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; site-link-check/1.0)' },
      })
      clearTimeout(timer)
      if (res.status < 400 || [403, 405, 406, 429, 501].includes(res.status)) {
        ok.push(url + ' ' + res.status)
        return
      }
      if (method === 'GET') {
        failed.push(url + ' HTTP ' + res.status)
        return
      }
    } catch (err) {
      clearTimeout(timer)
      if (method === 'GET') {
        failed.push(url + ' ' + (err?.name === 'AbortError' ? 'TIMEOUT' : (err?.cause?.code ?? err?.message ?? 'ERROR')))
        return
      }
    }
  }
}

const queue = urls.slice()
const workers = Array.from({ length: 16 }, async () => {
  while (queue.length) {
    const url = queue.shift()
    if (url) await check(url)
  }
})
await Promise.all(workers)

console.log('可达:', ok.length, '异常:', failed.length)
if (failed.length) {
  console.log('--- 需要处理 ---')
  for (const f of failed) console.log(f)
}
