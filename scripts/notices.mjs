import { readFileSync, writeFileSync } from 'node:fs'
const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/noto-sans-devanagari',
]
const sections = [
  'BaatBoard • third-party notices',
  'The fixed voices are synthetic speech generated with Kokoro-82M (Apache 2.0) using af_heart and hf_alpha. The model weights are not included. See docs/audio.md for sources and regeneration. BaatBoard illustrations were created with OpenAI image generation. See docs/art.md.',
]
for (const pkg of packages) {
  const dir = 'node_modules/' + pkg + '/'
  const version = JSON.parse(readFileSync(dir + 'package.json', 'utf8')).version
  const license = readFileSync(dir + 'LICENSE', 'utf8')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .trim()
  sections.push(pkg + ' ' + version + '\n' + '-'.repeat(40) + '\n' + license)
}
const content = sections.join('\n\n') + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync('public/credits.txt', 'utf8') !== content)
    throw Error('Regenerate credits with node scripts/notices.mjs')
} else writeFileSync('public/credits.txt', content)
