/** Replace published and draft branding with the church-approved original mark.
 * Dry run by default; pass --apply with SANITY_API_WRITE_TOKEN to update Sanity.
 */
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { createClient } from '@sanity/client';
import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });
config({ path: '.env', quiet: true });
const projectId = process.env.SANITY_PROJECT_ID || process.env.PUBLIC_SANITY_PROJECT_ID;
const token = process.env.SANITY_API_WRITE_TOKEN;
const apply = process.argv.includes('--apply');
if (!projectId || (apply && !token)) throw new Error('Project ID required; --apply also requires SANITY_API_WRITE_TOKEN.');
const client = createClient({ projectId, token,
  dataset: process.env.SANITY_DATASET || process.env.PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2026-03-31', useCdn: false, perspective: 'raw',
});
const files = [
  ['splashLogo', 'icon-splash-light.svg'], ['notFoundLogo', 'icon-light.svg'],
  ['headerLogoEn', 'logo-en-light.svg'], ['headerLogoZh', 'logo-zh-light.svg'],
  ['footerLogo', 'logo-bilingual-dark.svg'],
] as const;
try {
  const documents = await client.fetch<Array<{ _id: string; _rev: string; hashes: Record<string, string> }>>(
    `*[_id in ["siteBranding", "drafts.siteBranding"]]{_id, _rev, "hashes": {
      ${files.map(([field]) => `"${field}": ${field}.asset->sha1hash`).join(',')}
    }}`,
  );
  const contents = await Promise.all(files.map(async ([field, filename]) => {
    const content = await readFile(resolve('public/logo', filename));
    return { field, filename, content, hash: createHash('sha1').update(content).digest('hex') };
  }));
  const targets = documents.length ? documents : [{ _id: 'siteBranding', _rev: '', hashes: {} as Record<string, string> }];
  if (!targets.some(({ _id }) => _id === 'siteBranding')) targets.push({ _id: 'siteBranding', _rev: '', hashes: {} });
  const splash = await client.fetch<Array<{ _id: string; _rev: string; churchNameZh?: string }>>(
    '*[_id in ["splashPage", "drafts.splashPage"]]{_id, _rev, churchNameZh}',
  );
  let transaction = client.transaction();
  const uploaded = new Map<string, string>();
  for (const document of targets) {
    const changes = contents.filter(({ field, hash }) => document.hashes?.[field] !== hash);
    console.log(`${apply ? 'APPLY' : 'DRY RUN'} ${document._id}: ${changes.map(({ field }) => field).join(', ') || 'already current'}`);
    if (!apply || !changes.length) continue;
    const fields: Record<string, unknown> = {};
    for (const { field, filename, content } of changes) {
      if (!uploaded.has(filename)) {
        const asset = await client.assets.upload('file', content, { filename, contentType: 'image/svg+xml' });
        uploaded.set(filename, asset._id);
      }
      fields[field] = { _type: 'file', asset: { _type: 'reference', _ref: uploaded.get(filename) } };
    }
    transaction = transaction.createIfNotExists({ _id: document._id, _type: 'siteBranding' });
    transaction = transaction.patch(document._id, patch => document._rev
      ? patch.ifRevisionId(document._rev).set(fields) : patch.set(fields));
  }
  for (const document of splash) {
    if (document.churchNameZh === '伊的家華人基督教會') continue;
    console.log(`${apply ? 'APPLY' : 'DRY RUN'} ${document._id}: churchNameZh → 伊的家華人基督教會`);
    if (apply) transaction = transaction.patch(document._id, patch => patch.ifRevisionId(document._rev).set({ churchNameZh: '伊的家華人基督教會' }));
  }
  if (apply) await transaction.commit();

} catch (error) {
  // Sanity request errors include authorization headers; never dump the object.
  console.error('Logo replacement failed:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
}
