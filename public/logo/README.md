# Church logo assets

`source/ficcc-original.png` and `source/ficcc-original.svg` are the unchanged files supplied by the church. The supplied SVG embeds bitmap artwork; it is not a traced vector.

Run `npm run logos:generate` to compose that original mark into the existing English, Chinese, and bilingual layouts, light/dark marks, and adaptive favicon. The original PNG alpha channel preserves the artwork and supports the site's existing ink/cream colors. English wordmarks embed the existing Lora font so SVG images render consistently across devices. Chinese wordmarks retain SVG text with traditional Chinese serif system fallbacks. Side-by-side layouts use a 10-unit gap between the mark and text.

Approved names:
- First Ithaca Chinese Christian Church
- 伊的家華人基督教會

Sanity overrides local fallback logos. Preview the CMS replacement with `npm run sanity:replace:church-logos`; use `npm run sanity:replace:church-logos -- --apply` with the configured write token to replace published/draft logos and correct the splash-page Chinese name. The migration compares asset hashes and protects existing document revisions.
