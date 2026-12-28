import { getStore } from '@netlify/blobs'
import { BlobStore } from './blob-store'
import { scoresApi } from './scores-api'

export default (request: Request) => scoresApi(request, new BlobStore(getStore({ name: 'leaderboard', consistency: 'strong' })))

/** A booth screen checks every ten seconds, so this leaves room for several screens and phones on one network. */
export const config = { path: '/api/scores', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
