// Makes a folder that can be uploaded to Netlify: the built game in public/, plus the leaderboard as one edge function file.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { build } from 'vite'

const OUT = 'dist-netlify'
await rm(OUT, { recursive: true, force: true })
await mkdir(OUT)
await cp('dist', `${OUT}/public`, { recursive: true })
await writeFile(`${OUT}/netlify.toml`, '[build]\n  publish = "public"\n')
await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  // Netlify's edge runtime only knows Node's modules by their full name.
  resolve: { alias: { process: 'node:process' } },
  ssr: { noExternal: true, target: 'webworker' },
  build: {
    ssr: 'server/netlify-edge.ts',
    outDir: `${OUT}/netlify/edge-functions`,
    rollupOptions: { output: { entryFileNames: 'scores.js' } },
  },
})
console.log(`${OUT} is ready`)
