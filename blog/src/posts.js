// Markdown files have a small, deliberately strict front-matter format.
// Keep the template outside posts/ so it is never published.
export function parsePost(path, source) {
  const slug = path.split('/').pop()?.replace(/\.md$/, '');
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`${path}: use a lowercase kebab-case filename.`);
  }
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
  if (!match) throw new Error(`${path}: missing front matter (---).`);
  const metadata = {};
  const allowed = new Set(['title', 'date', 'description', 'tags', 'lang', 'cover', 'coveralt']);
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const field = line.match(/^([a-z]+):\s*(.*)$/);
    if (!field || !allowed.has(field[1]) || Object.hasOwn(metadata, field[1])) {
      throw new Error(`${path}: invalid or duplicate metadata: ${line}`);
    }
    metadata[field[1]] = field[2].trim();
  }
  for (const key of ['title', 'date', 'description']) {
    if (!metadata[key]) throw new Error(`${path}: missing ${key}.`);
  }
  const date = new Date(`${metadata.date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(metadata.date) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== metadata.date) {
    throw new Error(`${path}: date must be a valid YYYY-MM-DD date.`);
  }
  const body = match[2].trim();
  if (!body) throw new Error(`${path}: missing article content.`);
  const tags = [...new Set((metadata.tags || '').split(',').map(tag => tag.trim()).filter(Boolean))];
  const lang = metadata.lang || 'en';
  if (!/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/.test(lang)) throw new Error(`${path}: invalid language code.`);
  const cover = metadata.cover || '';
  const coverAlt = metadata.coveralt || '';
  // Keep covers local and require an accessible text alternative.
  if (cover && (!/^\/blog-assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:avif|webp|png|jpe?g|gif)$/i.test(cover) || !coverAlt)) {
    throw new Error(`${path}: cover must be a /blog-assets/ image path with coveralt.`);
  }
  if (!cover && coverAlt) throw new Error(`${path}: coveralt requires cover.`);
  const words = body.match(/[\p{L}\p{N}]+/gu)?.length || 0;
  return { slug, title: metadata.title, date: metadata.date, description: metadata.description, tags, lang, cover, coverAlt, body, readingMinutes: Math.max(1, Math.ceil(words / 200)) };
}

export function collectPosts(files) {
  return Object.entries(files).map(([path, source]) => parsePost(path, source))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

export function filterPosts(posts, query = '', tag = '') {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return posts.filter(post => {
    const haystack = [post.title, post.description, post.body, ...post.tags].join(' ').toLocaleLowerCase();
    return (!tag || post.tags.includes(tag)) && words.every(word => haystack.includes(word));
  });
}

export function postHref(slug) {
  return '/blog/?post=' + encodeURIComponent(slug);
}
