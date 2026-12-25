export type TtsRequest = {
  method?: string
  url?: string
  headers?: Record<string, string | string[] | undefined>
}

export type TtsResponse = {
  statusCode: number
  setHeader(name: string, value: string): void
  end(body?: string | Uint8Array): void
}

export type TtsHandlerOptions = {
  fetchImpl?: typeof fetch
  timeoutMs?: number
}

export function createTtsHandler(
  options?: TtsHandlerOptions,
): (req: TtsRequest, res: TtsResponse) => Promise<void>

declare const handler: (req: TtsRequest, res: TtsResponse) => Promise<void>
export default handler
