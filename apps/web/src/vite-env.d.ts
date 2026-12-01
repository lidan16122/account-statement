/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin for production builds; leave unset when the web app and API share an origin. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
