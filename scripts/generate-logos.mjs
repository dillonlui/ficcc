/** Compose the church-supplied mark with the existing wordmark layouts. */
import { readFile, writeFile } from 'node:fs/promises';

const directory = new URL('../public/logo/', import.meta.url);
const png = await readFile(new URL('source/ficcc-original.png', directory));
const image = `data:image/png;base64,${png.toString('base64')}`;
const lora = await readFile(new URL('../node_modules/@fontsource-variable/lora/files/lora-latin-wght-normal.woff2', import.meta.url));
const wordmarkFont = `<style>@font-face{font-family:WordmarkLora;src:url(data:font/woff2;base64,${lora.toString('base64')}) format('woff2');font-weight:400 700;font-style:normal}</style>`;
const light = '#33302A';
const dark = '#F5F2EC';
const chinese = '伊的家華人基督教會';

// The supplied SVG contains embedded bitmap data as well. Use the PNG's alpha
// channel directly, preserving the original artwork without tracing/redrawing it.
function mark(color, attributes = '') {
  return `<svg ${attributes} viewBox="180 0 840 1200">
    <defs><mask id="church-mark" mask-type="alpha" x="0" y="0" width="1200" height="1200"><image href="${image}" width="1200" height="1200"/></mask></defs>
    <rect width="1200" height="1200" fill="${color}" mask="url(#church-mark)"/>
  </svg>`;
}
function text(content, y, size, color, chineseText = false) {
  const family = chineseText ? "'Noto Serif TC', 'Songti TC', 'Noto Serif CJK TC', serif" : "WordmarkLora, Georgia, serif";
  return `  <text x="58" y="${y}" font-family="${family}" font-size="${size}" font-weight="500" fill="${color}">${content}</text>`;
}
function wordmark(kind, color) {
  const bilingual = kind === 'bilingual';
  const width = bilingual ? 290 : 270;
  const lines = kind === 'zh'
    ? [text(chinese, 36, 18, color, true)]
    : [text('First Ithaca Chinese', bilingual ? 19 : 24, bilingual ? 12 : 15, color),
       text('Christian Church', bilingual ? 34 : 42, bilingual ? 12 : 15, color),
       ...(bilingual ? [text(chinese, 51, 12, color, true)] : [])];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 56" width="${width}" height="56">
${kind === 'zh' ? '' : `  ${wordmarkFont}\n`}  ${mark(color, 'x="8" y="0" width="40" height="56"')}
${lines.join('\n')}
</svg>\n`;
}
for (const [filename, kind, color] of [
  ['logo-en-light.svg', 'en', light], ['logo-zh-light.svg', 'zh', light],
  ['logo-bilingual-light.svg', 'bilingual', light], ['logo-bilingual-dark.svg', 'bilingual', dark],
]) await writeFile(new URL(filename, directory), wordmark(kind, color));
for (const [filename, color] of [['icon-light.svg', light], ['icon-dark.svg', dark], ['icon-splash-light.svg', dark]]) {
  await writeFile(new URL(filename, directory), mark(color, 'xmlns="http://www.w3.org/2000/svg" width="84" height="120"') + '\n');
}
await writeFile(new URL('../favicon.svg', directory), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><style>rect{fill:${light}}@media(prefers-color-scheme:dark){rect{fill:${dark}}}</style>${mark(light, 'x="10" y="2" width="36" height="52"')}</svg>\n`);
console.log('Generated wordmarks, standalone marks, and favicon from the supplied church logo.');
