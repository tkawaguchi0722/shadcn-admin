// リフレッシュ処理の重複を防ぐためのPromise
let refreshPromise: Promise<boolean> | null = null

// CSRFトークンを管理するクラス
class CSRFTokenManager {
  private token: string | null = null

  setToken(token: string) {
    this.token = token
  }

  getToken(): string | null {
    return this.token
  }

  clearToken() {
    this.token = null
  }

  // CSRFトークンを取得するAPI呼び出し
  async fetchToken(): Promise<string | null> {
    try {
      const baseUrl = import.meta.env.MODE === 'production' 
        ? `${import.meta.env.VITE_API_TARGET}/api`
        : '/api'
      
      const response = await fetch(`${baseUrl}/csrf-token`, {
        method: 'GET',
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json()
        this.setToken(data.csrf_token)
        return data.csrf_token
      }
      return null
    } catch (error) {
      console.error('CSRF token fetch error:', error)
      return null
    }
  }
}

// CSRFトークンマネージャーのインスタンス
const csrfManager = new CSRFTokenManager()

// API呼び出し用のfetchラッパー
export const apiClient = {
  // CSRF認証が必要なエンドポイントを判定
  requiresCSRF(endpoint: string, method: string = 'GET'): boolean {
    const csrfEndpoints = [
      { path: '/posts/', methods: ['GET', 'POST', 'PUT', 'DELETE'] },
      { path: '/line/broadcast/', methods: ['POST'] },
      { path: '/logout', methods: ['POST'] },
      { path: '/refresh', methods: ['POST'] }
    ]
    
    return csrfEndpoints.some(({ path, methods }) =>
      endpoint.includes(path) && methods.includes(method.toUpperCase())
    )
  },

  async request<T = any>(
    endpoint: string,
    options: RequestInit = {},
    skipRefresh = false
  ): Promise<T> {
    // Use absolute URL in production, relative in development
    const baseUrl = import.meta.env.MODE === 'production' 
      ? `${import.meta.env.VITE_API_TARGET}/api`
      : '/api'
    
    const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`
    const method = options.method || 'GET'
    
    const config: RequestInit = {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    }

    // CSRF認証が必要な場合はトークンを追加
    if (this.requiresCSRF(endpoint, method)) {
      let csrfToken = csrfManager.getToken()
      
      // CSRFトークンがない場合は取得
      if (!csrfToken) {
        csrfToken = await csrfManager.fetchToken()
      }
      
      if (csrfToken) {
        config.headers = {
          ...config.headers,
          'X-CSRF-Token': csrfToken,
        }
      }
    }

    try {
      const response = await fetch(url, config)
      
      // 401エラーの場合は認証が必要
      if (response.status === 401 && !skipRefresh) {
        // リフレッシュトークンで再試行
        const refreshed = await this.refreshToken()
        if (refreshed) {
          // リフレッシュ成功、元のリクエストを再実行
          return this.request<T>(endpoint, options, true)
        } else {
          // リフレッシュ失敗、ログアウト処理
          await this.handleAuthFailure()
          throw new Error('Unauthorized')
        }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || 'API request failed')
      }

      // レスポンスがJSONでない場合もある
      const contentType = response.headers.get('content-type')
      if (contentType && contentType.includes('application/json')) {
        return await response.json()
      }
      
      return response as T
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  },

  async refreshToken(): Promise<boolean> {
    // 既にリフレッシュ処理中の場合は、その結果を待つ
    if (refreshPromise) {
      return refreshPromise
    }

    refreshPromise = this.executeRefresh()
    try {
      return await refreshPromise
    } finally {
      refreshPromise = null
    }
  },

  async executeRefresh(): Promise<boolean> {
    try {
      // Use absolute URL in production, relative in development
      const baseUrl = import.meta.env.MODE === 'production' 
        ? `${import.meta.env.VITE_API_TARGET}/api`
        : '/api'
      
      const response = await fetch(`${baseUrl}/refresh`, {
        method: 'POST',
        credentials: 'include',
      })

      if (response.ok) {
        console.log('Token refreshed successfully')
        return true
      } else {
        console.log('Token refresh failed')
        return false
      }
    } catch (error) {
      console.error('Token refresh error:', error)
      return false
    }
  },

  async handleAuthFailure(): Promise<void> {
    // 認証失敗時の処理（ログアウトとリダイレクト）
    try {
      // Use absolute URL in production, relative in development
      const baseUrl = import.meta.env.MODE === 'production' 
        ? `${import.meta.env.VITE_API_TARGET}/api`
        : '/api'
      
      // サーバー側のセッションクリア
      await fetch(`${baseUrl}/logout`, {
        method: 'POST',
        credentials: 'include',
      }).catch(() => {
        // ログアウトAPIが失敗してもクライアント側は続行
      })
    } finally {
      // ログイン画面にリダイレクト
      // window.location.href = '/sign-in'
    }
  },

  // GET request
  async get<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' })
  },

  // POST request
  async post<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    })
  },

  // PUT request
  async put<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    })
  },

  // DELETE request
  async delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' })
  },
}

// 認証関連のAPI
export const authApi = {
  async login(email: string, password: string) {
    const result = await apiClient.post('/login', { email, password })
    // ログイン成功後にCSRFトークンを取得
    await csrfManager.fetchToken()
    return result
  },

  async logout() {
    const result = await apiClient.post('/logout')
    // ログアウト時にCSRFトークンをクリア
    csrfManager.clearToken()
    return result
  },

  async getCurrentUser() {
    return apiClient.get('/me')
  },

  async refresh() {
    return apiClient.post('/refresh')
  },

  // CSRFトークンを手動で取得する関数
  async fetchCSRFToken() {
    return csrfManager.fetchToken()
  },

  // CSRFトークンを取得する関数
  getCSRFToken() {
    return csrfManager.getToken()
  },

  // CSRFトークンをクリアする関数
  clearCSRFToken() {
    csrfManager.clearToken()
  },
}

// CSRFマネージャーをエクスポート（必要に応じて外部からアクセス可能）
export { csrfManager }
