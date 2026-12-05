/// <reference types="electron-vite/node" />

// Declaration merging needs interface here; a type alias can't extend ImportMetaEnv.
interface ImportMetaEnv {
  readonly MAIN_VITE_SERVER_URL?: string
  readonly MAIN_VITE_SERVER_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
