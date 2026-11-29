interface ImportMetaEnv {
  /** Реализация авторизации: 'mock' (по умолчанию). */
  readonly VITE_AUTH_PROVIDER?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
