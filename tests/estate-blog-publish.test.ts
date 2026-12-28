import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import {
  buildCanonicalPostDocument,
  inferRepoMetadata,
  renderBibliographyWidgetHtml,
  renderCanonicalBlogPostPage,
  renderCanonicalBlogIndexPage,
  renderCanonicalPlateEditorShellPage,
  CURATED_TOPICS,
  type CanonicalBlogPostDocument,
} from '../bin/estate-blog-publish.ts';

const date = '2026-10-10';
const source = {
  number: 1,
  sourceId: 'one',
  title: 'Study',
  canonicalUrl: 'https://example.org/research',
  publisher: 'Example',
  authorityTier: 'peer_reviewed_research',
  contentSha256: 'a'.repeat(64),
  retrievedAt: date,
  r2SnapshotKey: 'study',
  sectionLocator: 'Methods',
  excerptOrParaphrase: 'Methods summary',
  claimId: 'claim',
  claimStatement: 'Example claim',
  backlinkIds: [],
} as const;
const post: CanonicalBlogPostDocument = {
  schemaVersion: 1,
  slug: 'study',
  title: 'Study',
  date,
  dateModified: date,
  author: 'Owner',
  description: 'Experiment',
  keyphrase: 'Study',
  tags: [],
  desk: 'Research',
  platforms: [],
  difficulty: 'advanced',
  format: 'reference',
  status: 'published',
  publishedRevisionId: 'version',
  evidence: {
    kind: 'researched',
    summary: 'Review',
    environment: 'Local',
    date,
    limitations: 'Fixture only',
  },
  heroImage: { src: '/hero.jpg', alt: 'Test result' },
  figures: [{ id: 'chart', alt: 'Outcome by year', svg: '<svg></svg>', caption: 'Annual totals' }],
  body: '{{figure:chart}}',
  widgets: [],
  faq: [],
  bibliography: [source],
};
const host = 'demo.example';
function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'estate-preview-'));
  const previous = process.env.ESTATE_REPOS_ROOT;
  process.env.ESTATE_REPOS_ROOT = root;
  t.after(() => {
    if (previous === undefined) delete process.env.ESTATE_REPOS_ROOT;
    else process.env.ESTATE_REPOS_ROOT = previous;
    rmSync(root, { recursive: true, force: true });
  });
  const dir = join(root, 'theme.tools/packages/blog/dist');
  mkdirSync(dir, { recursive: true });
  const modules = {
    site: `module.exports=new Proxy({
      escapeHtml:s=>String(s),renderArticle:s=>s,renderPostGrid:o=>JSON.stringify(o),
      renderTableOfContents:o=>o.headings.map(h=>'<a href="#'+h.id+'">'+h.text+'</a>').join(''),
      renderSiteNav:o=>JSON.stringify(o),renderSiteFooter:o=>JSON.stringify(o)
    },{get:(o,k)=>o[k]??(()=> '')})`,
    markdown: `module.exports={readingMinutes:()=>1,renderMarkdown:s=>'<p>'+s+'</p>',extractHeadings:()=>[]}`,
    cms: `module.exports={renderEditAffordance:()=>'',renderAddAffordance:()=>''}`,
    media: 'module.exports={}',
    widgets: 'module.exports={}',
    'related-posts': `module.exports={renderRelatedPosts:o=>'<aside>'+o.desk+' '+o.posts.map(p=>p.title).join(' ')+'</aside>'}`,
    schema: `module.exports={buildUnifiedBlogGraphSchema:o=>({'@graph':[
      {'@type':'BlogPosting',headline:o.headline,image:{url:o.heroImageUrl,width:1200,height:630},citation:o.citations},
      {'@type':'Person',image:{width:50}}]}),renderBlogJsonLd:g=>'<script type="application/ld+json">'+JSON.stringify(g)+'</script>'}`,
  };
  for (const [name, body] of Object.entries(modules)) writeFileSync(join(dir, name + '.js'), body);
  return inferRepoMetadata(host);
}
function read(t: TestContext) {
  const meta = fixture(t);
  return (patch: Record<string, unknown>) => {
    const scope = {
      repository: host,
      host,
      slug: post.slug,
      issueId: 'one',
      revisionId: post.publishedRevisionId,
    };
    const digest = (data: string) => createHash('sha256').update(data).digest('hex');
    const documentJson = JSON.stringify({ ...post, ...patch });
    const plateJson = JSON.stringify({
      slug: post.slug,
      title: post.title,
      revisionId: scope.revisionId,
      blockCount: 1,
      value: [{ type: 'p', children: [{ text: post.body }] }],
    });
    const decision = { ...scope, approvalId: 'ok', documentSha256: digest(documentJson) };
    return buildCanonicalPostDocument(meta, {
      scope: () => scope,
      approval: () => ({ ...decision, status: 'approved' }),
      receipt: () => ({ ...decision, status: 'published', plateSha256: digest(plateJson) }),
      revision: () => ({ documentJson, plateJson }),
    });
  };
}
test('catalog suggestions remain descriptive', (t) => {
  fixture(t);
  for (const [repo, topic] of Object.entries(CURATED_TOPICS)) {
    const meta = inferRepoMetadata(repo);
    assert.equal(meta.articleTitle, topic.title);
    assert.match(meta.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok([1, 2, 3].includes(meta.wave));
    assert.throws(() => buildCanonicalPostDocument(meta), /cannot authorize/);
  }
});
test('calendar dates and offset-qualified instants preserve editorial order', (t) => {
  const load = read(t);
  assert.deepEqual(load({}).document, post);
  const dateModified = date + 'T07:00:00-05:00';
  assert.equal(
    load({ date: date + 'T11:30:00Z', dateModified }).document.dateModified,
    dateModified,
  );
  assert.throws(() => load({ date: date + 'T12:01:00Z', dateModified }));
  for (const bad of [
    date + 'T17:30:00',
    date + 'T24:00:00Z',
    date + 'T01:10:00+25:00',
    '2026-02-30',
  ]) {
    assert.throws(() => load({ dateModified: bad }), bad);
    assert.throws(() => load({ bibliography: [{ ...source, retrievedAt: bad }] }), bad);
  }
});
test('readback rejects invalid geometry and duplicate citation anchors', (t) => {
  const load = read(t);
  for (const width of [0, -1, 0.5, '1600', null]) {
    assert.throws(() => load({ heroImage: { ...post.heroImage, width } }));
    assert.throws(() => load({ figures: [{ ...post.figures[0], width }] }));
  }
  assert.throws(() => load({ bibliography: [source, { ...source, sourceId: 'two' }] }));
});
test('hero metadata agrees across graph and social cards without assuming dimensions', (t) => {
  fixture(t);
  for (const dims of [{}, { width: 640, height: 480 }, { height: 721 }]) {
    const html = renderCanonicalBlogPostPage(
      { ...post, heroImage: { ...post.heroImage, ...dims } },
      host,
    );
    const graph = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)![1])['@graph'];
    assert.deepEqual(graph[0].image, { url: 'https://demo.example/hero.jpg', ...dims });
    assert.deepEqual(graph[1].image, { width: 50 });
    assert.deepEqual(graph[0].citation, [source.canonicalUrl]);
    for (const name of ['width', 'height'] as const) {
      const match = html.match(new RegExp('og:image:' + name + '" content="([0-9]+)"'));
      assert.equal(match?.[1], dims[name] === undefined ? undefined : String(dims[name]));
    }
    assert.match(html, /name="author" content="Owner"/);
  }
});
test('article includes supplied figure text, bibliography links and same-desk reading only', (t) => {
  fixture(t);
  const html = renderCanonicalBlogPostPage(post, host, [
    post,
    { ...post, slug: 'two', title: 'Sibling' },
    { ...post, slug: 'three', title: 'Other', desk: 'Travel' },
  ]);
  assert.match(html, /Outcome by year/);
  assert.match(html, /href="#bibliography-heading"/);
  assert.match(html, /<aside>Research Sibling<\/aside>/);
  assert.doesNotMatch(html, /\/blog\/new/);
  const index = renderCanonicalBlogIndexPage([post], host);
  assert.doesNotMatch(index, /\/blog\/new/);
  assert.match(index, /"tag":"Research"/);
  const editor = renderCanonicalPlateEditorShellPage({
    host,
    slug: '',
    title: 'Draft',
    isNew: true,
  });
  assert.match(editor, /rel="canonical" href="https:\/\/demo.example\/blog\/new"/);
  assert.match(editor, /href="\/blog">← Back to articles/);
  assert.doesNotMatch(editor, /data-owner=/);
});

test('metadata retains literal markup without ending a structured data block', t => {
  fixture(t);
  const title = 'One </script> & two <examples>';
  const article = { ...post, title };
  const graph = (html: string) => JSON.parse(
    html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1],
  );
  assert.equal(graph(renderCanonicalBlogPostPage(article, host))['@graph'][0].headline, title);
  assert.equal(graph(renderCanonicalBlogIndexPage([article], host)).mainEntity.itemListElement[0].name, title);
});

test('static SVG renders in image context with dimensions and an accessible caption', t => {
  fixture(t);
  const svg = '<svg viewBox="0 0 80 40"><title>Évolution</title></svg>';
  const figure = { ...post.figures[0], width: 80, height: 40, svg };
  const html = renderCanonicalBlogPostPage({ ...post, figures: [figure] }, host);
  assert.doesNotMatch(html, /<svg/);
  const image = html.match(/<img [^>]*src="data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)"[^>]*>/);
  assert.ok(image);
  assert.match(image[0], /alt="Outcome by year"/);
  assert.match(image[0], /width="80"/);
  assert.match(image[0], /height="40"/);
  assert.match(html, /<figcaption>Annual totals<\/figcaption>/);
  const xml = Buffer.from(image[1], 'base64').toString();
  assert.match(xml, /xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(xml, /Évolution/);
});

test('reject ambiguous anchors at the standalone bibliography boundary', t => {
  fixture(t);
  for (const number of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => renderBibliographyWidgetHtml([{ ...source, number }]), /citation/);
  }
  assert.throws(() => renderBibliographyWidgetHtml([source, source]), /citation/);
});

test('reject malformed image and source URLs and duplicate visual references', t => {
  const load = read(t);
  for (const src of ['/\n/example.org/file', '/dir\\file', 'https:example.org', 'https://example.org/foo bar']) {
    assert.throws(() => load({ heroImage: { ...post.heroImage, src } }));
  }
  for (const canonicalUrl of ['https:example.org', 'https://example.org/\tfile']) {
    assert.throws(() => load({ bibliography: [{ ...source, canonicalUrl }] }));
  }
  assert.throws(() => load({ figures: [post.figures[0], post.figures[0]] }));
  const widget = { id: 'duplicate', type: 'chart', data: {} };
  assert.throws(() => load({ widgets: [widget, widget] }));
});

test('all preview card paths reject malformed image references', t => {
  fixture(t);
  const bad = { ...post, slug: 'sibling', heroImage: { ...post.heroImage, src: '//invalid.example/image' } };
  assert.throws(() => renderCanonicalBlogIndexPage([bad], host), /image URL/);
  assert.throws(() => renderCanonicalBlogPostPage(post, host, [bad]), /image URL/);
  assert.throws(() => renderCanonicalBlogPostPage(bad, host), /image URL/);
});
