/// <reference types="vite/client" />

// 本地版不读取任何环境变量；如需自定义本地存储键名，可在此扩展。
interface ImportMetaEnv {
  readonly VITE_STORAGE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
