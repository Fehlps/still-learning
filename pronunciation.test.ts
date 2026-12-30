import { describe, it, expect } from 'vitest'
// @ts-expect-error JS serverless module
import { createPronunciationHandler } from './api/pronunciation.js'

function mockRes() {
  const headers: Record<string, string> = {}
  return {
    statusCode: 0,
    headers,
    body: '',
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = v
    },
    end(chunk = '') {
      this.body = String(chunk)
    },
  }
}

describe('/api/pronunciation contract', () => {
  it('rejects non-POST methods with 405', async () => {
    const handler = createPronunciationHandler({ getApiKey: () => 'test-key' })
    const res = mockRes()
    await handler({ method: 'GET', headers: { host: 'localhost:5173' } }, res)
    expect(res.statusCode).toBe(405)
    expect(res.headers['allow']).toBe('POST')
  })

  it('rejects cross-origin requests with 403', async () => {
    const handler = createPronunciationHandler({ getApiKey: () => 'test-key' })
    const res = mockRes()
    await handler(
      {
        method: 'POST',
        headers: { host: 'still-learning-gamma.vercel.app', origin: 'https://evil.example' },
        body: { target: 'Hello world', audioBase64: 'AAAA' },
      },
      res,
    )
    expect(res.statusCode).toBe(403)
  })

  it('returns 503 NO_API_KEY when GEMINI_API_KEY is missing', async () => {
    const handler = createPronunciationHandler({ getApiKey: () => '' })
    const res = mockRes()
    await handler(
      {
        method: 'POST',
        headers: { host: 'localhost:5173' },
        body: { target: 'Hello world', audioBase64: 'AAAA' },
      },
      res,
    )
    expect(res.statusCode).toBe(503)
    expect(JSON.parse(res.body).code).toBe('NO_API_KEY')
  })

  it('returns structured pronunciation evaluation from Gemini audio response', async () => {
    const fakeFetch = async () => ({
      ok: true,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      score: 86,
                      passed: true,
                      heard: 'The students agree they have too much homework.',
                      words: [
                        { word: 'The', status: 'ok' },
                        { word: 'students', status: 'ok' },
                        { word: 'agree', status: 'improve' },
                      ],
                      tipPt: 'Em "agree", alongue um pouco mais o som final de "ee".',
                    }),
                  },
                ],
              },
            },
          ],
        }
      },
    })

    const handler = createPronunciationHandler({
      fetchImpl: fakeFetch as unknown as typeof fetch,
      getApiKey: () => 'test-key',
    })
    const res = mockRes()
    await handler(
      {
        method: 'POST',
        headers: { host: 'localhost:5173', origin: 'http://localhost:5173' },
        body: {
          target: 'The students agree they have too much homework.',
          audioBase64: 'UklGRg==',
          mimeType: 'audio/webm;codecs=opus',
          lang: 'en',
        },
      },
      res,
    )
    expect(res.statusCode).toBe(200)
    const data = JSON.parse(res.body)
    expect(data.score).toBe(86)
    expect(data.passed).toBe(true)
    expect(data.words).toHaveLength(3)
    expect(data.tipPt).toContain('agree')
  })
})
