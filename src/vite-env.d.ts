/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_RAW_DIFF_MAX_BYTES?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
