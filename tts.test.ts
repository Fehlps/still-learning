import { describe, it, expect, vi } from 'vitest'
import { createTtsHandler, type TtsRequest, type TtsResponse } from './api/tts.js'

function createMockRes() {
  const headers: Record<string, string> = {}
  let body: string | Uint8Array | undefined
  const res: TtsResponse & {
    headers: Record<string, string>
    body: string | Uint8Array | undefined
  } = {
    statusCode: 0,
    headers,
    body: undefined,
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value
    },
    end(chunk?: string | Uint8Array) {
      body = chunk
      res.body = body
    },
  }
  return res
}

function makeAudioResponse(bytes = [0xff, 0xfb, 0x90, 0x00], contentType = 'audio/mpeg') {
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: { 'content-type': contentType },
  })
}

describe('/api/tts contract', () => {
  it('rejects non-GET requests with 405 Method Not Allowed and Allow: GET', async () => {
    const fetchMock = vi.fn()
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()

    await handler({ method: 'POST', url: '/api/tts?q=hello', headers: { host: 'still.app' } }, res)

    expect(res.statusCode).toBe(405)
    expect(res.headers['allow']).toBe('GET')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['cache-control']).toBe('no-store')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects cross-origin third-party requests with 403 Forbidden', async () => {
    const fetchMock = vi.fn()
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()

    await handler(
      {
        method: 'GET',
        url: '/api/tts?q=hello',
        headers: {
          host: 'still-learning.vercel.app',
          origin: 'https://evil-scraper.example',
        },
      },
      res,
    )

    expect(res.statusCode).toBe(403)
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['cache-control']).toBe('no-store')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects localhost Origin against a production Host with 403 Forbidden', async () => {
    const fetchMock = vi.fn()
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()

    await handler(
      {
        method: 'GET',
        url: '/api/tts?q=hello',
        headers: {
          host: 'still-learning-gamma.vercel.app',
          origin: 'http://localhost:5173',
        },
      },
      res,
    )

    expect(res.statusCode).toBe(403)
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['cache-control']).toBe('no-store')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('allows same-origin and localhost dev requests', async () => {
    const fetchMock = vi.fn(async () => makeAudioResponse())
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })

    const sameOriginRes = createMockRes()
    await handler(
      {
        method: 'GET',
        url: '/api/tts?q=hello',
        headers: {
          host: 'still-learning.vercel.app',
          origin: 'https://still-learning.vercel.app',
        },
      },
      sameOriginRes,
    )
    expect(sameOriginRes.statusCode).toBe(200)

    const localhostRes = createMockRes()
    await handler(
      {
        method: 'GET',
        url: '/api/tts?q=hello',
        headers: {
          host: 'localhost:5173',
          referer: 'http://127.0.0.1:4173/',
        },
      },
      localhostRes,
    )
    expect(localhostRes.statusCode).toBe(200)
  })

  it('returns 400 when q is missing or whitespace', async () => {
    const fetchMock = vi.fn()
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()

    await handler({ method: 'GET', url: '/api/tts?q=%20%20%20', headers: { host: 'still.app' } }, res)

    expect(res.statusCode).toBe(400)
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['cache-control']).toBe('no-store')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('clamps q to 200 characters before calling upstream', async () => {
    let capturedUrl = ''
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      capturedUrl = String(url)
      return makeAudioResponse()
    })
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()
    const longText = 'a'.repeat(260)

    await handler({ method: 'GET', url: `/api/tts?lang=en&q=${longText}`, headers: { host: 'still.app' } }, res)

    expect(res.statusCode).toBe(200)
    const upstreamQ = new URL(capturedUrl).searchParams.get('q')
    expect(upstreamQ).toBe('a'.repeat(200))
  })

  it('rejects non-audio upstream payloads (e.g. HTML CAPTCHA) with 502 and Cache-Control: no-store', async () => {
    const fetchMock = vi.fn(async () =>
      new Response('<html><body>Sorry, CAPTCHA</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    )
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()

    await handler({ method: 'GET', url: '/api/tts?q=hello', headers: { host: 'still.app' } }, res)

    expect(res.statusCode).toBe(502)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })

  it('rejects empty audio buffers with 502 and Cache-Control: no-store', async () => {
    const fetchMock = vi.fn(async () => makeAudioResponse([], 'audio/mpeg'))
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()

    await handler({ method: 'GET', url: '/api/tts?q=hello', headers: { host: 'still.app' } }, res)

    expect(res.statusCode).toBe(502)
    expect(res.headers['cache-control']).toBe('no-store')
  })

  it('returns 502 with Cache-Control: no-store on upstream timeout or network error', async () => {
    const slowFetch = vi.fn((_url: string | URL | Request, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted', 'AbortError'))
        })
      })
    })
    const timeoutHandler = createTtsHandler({
      fetchImpl: slowFetch as unknown as typeof fetch,
      timeoutMs: 25,
    })
    const timeoutRes = createMockRes()

    await timeoutHandler({ method: 'GET', url: '/api/tts?q=hello', headers: { host: 'still.app' } }, timeoutRes)

    expect(timeoutRes.statusCode).toBe(502)
    expect(timeoutRes.headers['cache-control']).toBe('no-store')
    expect(timeoutRes.headers['x-content-type-options']).toBe('nosniff')

    const errorFetch = vi.fn(async () => {
      throw new Error('ECONNRESET')
    })
    const errorHandler = createTtsHandler({ fetchImpl: errorFetch as unknown as typeof fetch })
    const errorRes = createMockRes()

    await errorHandler({ method: 'GET', url: '/api/tts?q=hello', headers: { host: 'still.app' } }, errorRes)

    expect(errorRes.statusCode).toBe(502)
    expect(errorRes.headers['cache-control']).toBe('no-store')
  })

  it('returns 200 with audio/mpeg, nosniff, and CDN cache headers for valid upstream audio', async () => {
    const payload = [0x49, 0x44, 0x33, 0x03, 0x00]
    const fetchMock = vi.fn(async () => makeAudioResponse(payload, 'audio/mpeg'))
    const handler = createTtsHandler({ fetchImpl: fetchMock as unknown as typeof fetch })
    const res = createMockRes()

    await handler(
      {
        method: 'GET',
        url: '/api/tts?lang=en&q=hello',
        headers: { host: 'still.app', origin: 'https://still.app' },
      } satisfies TtsRequest,
      res,
    )

    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toBe('audio/mpeg')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['cache-control']).toBe('public, max-age=86400, s-maxage=604800')
    expect(res.body instanceof Uint8Array ? Array.from(res.body) : []).toEqual(payload)
  })
})
