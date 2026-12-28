import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, type Plugin } from 'vite'
import { MemoryStore, scoresApi } from './server/scores-api'

/** Runs the leaderboard inside `npm run dev` and `npm run preview`. Its scores are gone when the server stops. */
function localScores(): Plugin {
  const store = new MemoryStore()
  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    const chunks: Buffer[] = []
    for await (const chunk of request) chunks.push(chunk as Buffer)
    const body = request.method === 'GET' ? undefined : Buffer.concat(chunks)
    const reply = await scoresApi(new Request('http://localhost/api/scores', { method: request.method ?? 'GET', body }), store)
    response.writeHead(reply.status, Object.fromEntries(reply.headers))
    response.end(await reply.text())
  }
  return {
    name: 'local-scores',
    configureServer: (server) => void server.middlewares.use('/api/scores', handle),
    configurePreviewServer: (server) => void server.middlewares.use('/api/scores', handle),
  }
}

export default defineConfig({ plugins: [localScores()] })
