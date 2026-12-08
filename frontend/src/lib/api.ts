export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let ssrFetchActive = false

export function setSsrFetchContext(active: boolean): void {
  ssrFetchActive = active
}

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined' && !ssrFetchActive) {
    return ''
  }
  const envUrl =
    typeof process !== 'undefined'
      ? process.env?.BACKEND_URL || process.env?.API_URL || 'http://127.0.0.1:5000'
      : 'http://127.0.0.1:5000'
  return envUrl.replace(/\/+$/, '')
}

export async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const apiPath = path.startsWith('/api') ? path : `/api${path.startsWith('/') ? path : `/${path}`}`
  const isServer = typeof window === 'undefined' || ssrFetchActive
  const url = isServer ? new URL(apiPath, getApiBaseUrl()).toString() : apiPath

  const headers = new Headers(options.headers || {})
  headers.set('X-Requested-With', 'XMLHttpRequest')
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  let controller: AbortController | undefined
  let timeoutId: ReturnType<typeof setTimeout> | undefined

  if (isServer && !options.signal) {
    controller = new AbortController()
    timeoutId = setTimeout(() => controller?.abort(), 5000)
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal ?? controller?.signal,
      ...(isServer ? {} : { credentials: 'include' as RequestCredentials }),
    })

    let responseData: any = null
    const contentType = response.headers.get('content-type')
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json()
    }

    if (!response.ok) {
      const errorMsg = responseData?.error || `Request failed with status ${response.status}`
      throw new ApiError(errorMsg, response.status)
    }

    return responseData as T
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}
