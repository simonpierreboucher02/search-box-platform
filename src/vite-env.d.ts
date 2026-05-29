/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SEARCHBOX_DOMAIN?: string;
  readonly VITE_SEARCHBOX_SEARCH_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
