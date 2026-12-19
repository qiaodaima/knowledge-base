import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const output = 'doc_build'

for (const file of readdirSync(output, { recursive: true })) {
  if (!/\.(js|css|html|json|xml|map)$/.test(file)) {
    continue
  }

  const path = join(output, file)
  const content = readFileSync(path, 'utf8')

  // FlexSearch 把构建机的 import.meta.url 写进备用 Worker 路径。仅替换该依赖的本地前缀。
  const clean = content.replace(
    /file:\/\/\/[^"'\s]+\/node_modules\/flexsearch\/dist\/flexsearch\.bundle\.module\.min\.mjs/g,
    'flexsearch.bundle.module.min.mjs',
  )

  if (/file:\/\/\/|\/Users\/|\/home\/runner\/work\//.test(clean)) {
    throw new Error(`${file} 包含本地路径，请检查后再发布`)
  }

  if (clean !== content) {
    writeFileSync(path, clean)
  }
}
