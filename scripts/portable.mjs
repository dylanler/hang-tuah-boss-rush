// Produce an offline copy with no external fetches, including fonts and textures.
import { build } from 'vite'
import { readFile, writeFile, readdir } from 'node:fs/promises'
const bundle = await build({
  configFile: false,
  build: {
    write: false,
    assetsInlineLimit: 1000000,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const asset = (name) => bundle.output.find((a) => a.fileName.endsWith(name))
const uri = async (path, type) => 'data:' + type + ';base64,' + (await readFile(path)).toString('base64')
const maps = {}
for (const name of await readdir('public')) {
  if (name.endsWith('.webp')) maps[name.slice(0, -5)] = await uri('public/' + name, 'image/webp')
  if (['score.mp3', 'intro.mp3', 'payoff.mp3'].includes(name))
    maps[name] = await uri('public/' + name, 'audio/mpeg')
}
const emblem = await uri('public/keris.svg', 'image/svg+xml')
const css = asset('.css').source.replaceAll('/alloy.webp', maps.alloy)
const html = asset('.html')
  .source.replaceAll('/keris.svg', emblem)
  .replace(/<script[^>]+src="[^"]*\.js"[^>]*><\/script>/, '')
  .replace(/<link[^>]+href="[^"]*\.css"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () =>
      '<script>window.ledangMaps=' +
      JSON.stringify(maps) +
      '</script><script type="module">' +
      asset('.js').code +
      '</script></body>',
  )
const credits = await readFile('public/credits.txt', 'utf8')
await writeFile('Taming-Sari.html', html + '\n<!--\n' + credits + '\n-->\n')
