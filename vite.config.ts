import { defineConfig } from 'vite'
import config from './vercel.json' with {type:'json'}

export default defineConfig({
  preview: {
    headers: Object.fromEntries(
      config.headers.flatMap((rule) => rule.headers.map((h) => [h.key, h.value])),
    ),
  },
  build: {
    rolldownOptions: {
      onwarn(warning, log) {
        // Only React client-side components are built. Lucide's server-component directive is immaterial.
        if (
          warning.code === 'MODULE_LEVEL_DIRECTIVE' &&
          warning.message.includes('use client') &&
          warning.message.includes('lucide-react')
        )
          return
        log(warning)
      },
    },
  },
})
