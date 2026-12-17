import assert from 'node:assert/strict';
import {copyFile, mkdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';

import {publishEditionPages, renderEditionHistory} from './edition-pages.ts';
import {readPreviousEditions} from './previous-pages.ts';
import {retainPreviousPages} from './retain-pages.ts';
import {projectRoot, readAppRelease} from './app-dependency.ts';

import {buildThreeVisits} from './build-three-visits.ts';

const site = path.join(projectRoot, 'site');
const publish = JSON.parse(await readFile(path.join(site, 'publication.json'), 'utf8')) as {
  title: string;
  story: string;
  edition: string;
  publicUrl: string;
  samplesSourceCommit: string;
  workSourceCommit: string;
};
assert.match(publish.samplesSourceCommit, /^[a-f0-9]{40}$/u);
assert.match(publish.workSourceCommit, /^[a-f0-9]{40}$/u);
assert.equal(
  publish.edition,
  'editions/app-' + (await readAppRelease()).version + '-' + publish.workSourceCommit.slice(0, 7),
);
assert(new URL(publish.publicUrl).pathname.endsWith(`/${publish.edition}/stories/${publish.story}/`));

const previousEditions = await readPreviousEditions(projectRoot);
const pages = path.join(projectRoot, 'dist/pages');
const edition = path.join(pages, publish.edition);
const story = path.join(edition, 'stories', publish.story);
const details = (await readFile(path.join(site, 'details.html'), 'utf8'))
  .replaceAll('{{edition}}', publish.edition)
  .replaceAll('{{editionPath}}', path.posix.basename(publish.edition) + '/')
  .replaceAll('{{previousEditions}}', renderEditionHistory(previousEditions))
  .replaceAll('{{storyPath}}', `${publish.edition}/stories/${publish.story}/`)
  .replaceAll('{{encodedWorkUrl}}', encodeURIComponent(publish.publicUrl))
  .replaceAll('{{appVersion}}', (await readAppRelease()).version);
await rm(pages, {recursive: true, force: true});
await buildThreeVisits({outputDirectory: story});

const storyHtml = (await readFile(path.join(site, 'story.html'), 'utf8'))
  .replaceAll('{{appVersion}}', (await readAppRelease()).version)
  .replaceAll('{{encodedWorkUrl}}', encodeURIComponent(publish.publicUrl));
assert(!storyHtml.includes('{{'), 'Unresolved story page placeholder.');
for (const match of storyHtml.matchAll(/project_url=([^"&]+)/gu)) {
  const projectUrl = decodeURIComponent(match[1]!);
  assert(projectUrl.startsWith(publish.publicUrl), 'Editor link must use the current edition.');
  const filename = projectUrl.slice(publish.publicUrl.length);
  assert.match(filename, /^[a-z0-9.-]+\.sb3$/u);
  assert((await stat(path.join(story, filename))).isFile(), `Missing editor project ${filename}`);
}

await Promise.all([
  writeFile(path.join(story, 'index.html'), storyHtml),
  copyFile(path.join(site, 'site-shell.css'), path.join(edition, 'site-shell.css')),
  copyFile(path.join(site, 'favicon.png'), path.join(edition, 'favicon.png')),
  copyFile(path.join(site, 'publication.json'), path.join(edition, 'publication.json')),
  copyFile(path.join(projectRoot, 'LICENSE'), path.join(edition, 'LICENSE')),
  writeFile(path.join(pages, '.nojekyll'), ''),
  writeFile(path.join(pages, 'index.html'), details),
]);

await retainPreviousPages(projectRoot, pages);
await publishEditionPages(pages, publish, previousEditions, 'web-4.0/index.html');

for (const [html, directory] of [[storyHtml, story], [details, pages]] as const) {
  for (const match of html.matchAll(/(?:href|src|srcset)="([a-z0-9./-]+)"/giu)) {
    const relative = match[1]!;
    const target = path.join(directory, relative.endsWith('/') ? relative + 'index.html' : relative);
    assert((await stat(target)).isFile(), `Missing public file ${relative}`);
  }
}

