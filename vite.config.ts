import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { buildAudio } from './scripts/audio-bank.ts'
import { defineConfig } from 'vite'
import config from './vercel.json' with { type: 'json' }

const audio = buildAudio()
writeFileSync('public/audio.bin', audio)
const integrity = 'sha256-' + createHash('sha256').update(audio).digest('base64')
export default defineConfig({
  define: { __AUDIO_INTEGRITY__: JSON.stringify(integrity) },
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
