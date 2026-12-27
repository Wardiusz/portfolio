import React, { useEffect, useLayoutEffect, useMemo, useState, useRef } from 'react';
import { ArrowLeft, ArrowUpRight, Search, X, FileText, Copy, Check } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';
import { collectPosts, filterPosts, postHref } from './posts.js';
import { blogDestination, shouldHandleBlogClick } from './navigation.js';
import remarkInlineTextSize from './inlineTextSize.js';
import remarkMarkdownAlerts, { MarkdownBlockquote } from './markdownAlerts.js';

const files = import.meta.glob('../posts/*.md', { eager: true, query: '?raw', import: 'default' });
let posts = [], contentError = null;
try { posts = collectPosts(files); }
catch (error) { contentError = error; console.error(error); }

function SiteNav() {
  return <nav className="blog-nav" aria-label="Site navigation">
    <a className="blog-brand" href="/" aria-label="Back to portfolio"><span className="blog-mark">W.</span><span>wardiusz<span className="accent">.dev</span></span></a>
    <div className="blog-nav-links">
      {import.meta.env.MODE !== 'portfolio-only' && <a href="/tulip/">/tulip</a>}
      <a href="/blog/" aria-current="page">/blog</a>
    </div>
  </nav>;
}

function Prompt({ children }) {
  return <p className="blog-prompt"><span>root@wardiusz:~$</span> {children}</p>;
}

function Tags({ tags, selected, onSelect }) {
  return tags.length > 0 && <div className="blog-tags" aria-label="Tags">
    {tags.map(tag => onSelect
      ? <button type="button" className={selected === tag ? 'tag active' : 'tag'} aria-pressed={selected === tag} key={tag} onClick={() => onSelect(selected === tag ? '' : tag)}>{tag}</button>
      : <a className="tag" href={'/blog/?tag=' + encodeURIComponent(tag)} key={tag}>{tag}</a>)}
  </div>;
}

function PostMeta({ post }) {
  return <div className="post-meta"><time dateTime={post.date}>{post.date}</time><span aria-hidden="true">·</span><span>{post.readingMinutes} min read</span></div>;
}

function Archive({ initialTag }) {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState(initialTag || '');
  const tags = useMemo(() => [...new Set(posts.flatMap(post => post.tags))].sort((a, b) => a.localeCompare(b)), []);
  const results = useMemo(() => filterPosts(posts, query, tag), [query, tag]);
  function clear() { setQuery(''); setTag(''); }
  return <>
    <header className="blog-heading blog-enter">
      <Prompt>./blog.sh</Prompt>
      <h1>Blog<span className="accent">.</span></h1>
      <p>Development notes, projects and things I learn along the way.</p>
    </header>
    <section className="archive cli-window blog-enter" aria-label="Blog archive">
      <div className="cli-bar"><span className="traffic" aria-hidden="true"><i/><i/><i/></span><span>~/blog — posts</span><span className="cli-state">{contentError ? 'ERROR' : 'READY'}</span></div>
      {contentError ? <div className="archive-empty"><p className="empty-status">[ ERROR ] Could not load the blog archive.</p></div> : <>
        <div className="archive-tools">
          <div className="archive-command"><span className="accent">$</span> ls -lt posts/ <span className="archive-count" role="status">{results.length}{results.length !== posts.length ? ' / ' + posts.length : ''} {posts.length === 1 ? 'post' : 'posts'}</span></div>
          {posts.length > 0 && <>
            <label className="blog-search"><Search size={17} aria-hidden="true"/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search posts..." aria-label="Search posts"/>{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={15}/></button>}</label>
            <Tags tags={tags} selected={tag} onSelect={setTag}/>
          </>}
        </div>
        {results.length ? <ul className="archive-list">
          {results.map(post => <li className={post.cover ? 'post-row has-cover' : 'post-row'} key={post.slug}>
            {post.cover
              ? <a className="post-cover-link" href={postHref(post.slug)} tabIndex={-1} aria-hidden="true"><img src={post.cover} alt="" loading="lazy" decoding="async"/></a>
              : <span className="file-icon" aria-hidden="true"><FileText size={22} strokeWidth={1.5}/></span>}
            <div className="post-summary" lang={post.lang}><PostMeta post={post}/><h2><a href={postHref(post.slug)}>{post.title}</a></h2><p>{post.description}</p><Tags tags={post.tags} selected={tag} onSelect={setTag}/></div>
            <a className="post-open" href={postHref(post.slug)} aria-label={'Read ' + post.title}><ArrowUpRight size={20}/></a>
          </li>)}
        </ul> : <div className="archive-empty">
          <FileText size={34} strokeWidth={1.2} aria-hidden="true"/>
          <h2>{posts.length ? 'No matching posts.' : 'No posts yet.'}</h2>
          {posts.length ? <button type="button" className="text-button" onClick={clear}>Clear filters <X size={14}/></button> : <p>Check back soon for the first article.</p>}
        </div>}
      </>}
    </section>
  </>;
}

function CodeBlock({ node, children, ...props }) {
  const pre = useRef(null);
  const [status, setStatus] = useState('');
  const language = node?.children?.find(child => child.tagName === 'code')?.properties?.className
    ?.find(name => name.startsWith('language-'))?.slice(9) || 'text';
  useEffect(() => {
    if (!status) return;
    const timeout = setTimeout(() => setStatus(''), 2300);
    return () => clearTimeout(timeout);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent || '');
      setStatus('Copied!');
    } catch {
      setStatus('Copy failed');
    }
  }

  return <div className="code-block">
    <div className="code-bar"><span>{language}</span><button type="button" onClick={copy} aria-label={'Copy ' + language + ' code'}>{status === 'Copied!' ? <Check size={14}/> : <Copy size={14}/>}<span role="status">{status || 'Copy'}</span></button></div>
    <pre ref={pre} {...props}>{children}</pre>
  </div>;
}

function CaptionedParagraph({ node, children, ...props }) {
  const elements = node?.children?.filter(child => child.type !== 'text' || child.value.trim()) || [];
  const img = elements.length === 1 && elements[0].tagName === 'img' ? elements[0] : null;
  if (img) return <figure className="article-figure">{children}{img.properties?.title && <figcaption>{img.properties.title}</figcaption>}</figure>;
  return <p {...props}>{children}</p>;
}

function Article({ post }) {
  return <article className="article blog-enter" lang={post.lang}>
    <a className="back-link" href="/blog/"><ArrowLeft size={16}/> All posts</a>
    <header className="article-heading">
      <Prompt>cat posts/{post.slug}.md</Prompt>
      <PostMeta post={post}/>
      <h1>{post.title}</h1>
      <p>{post.description}</p>
      <Tags tags={post.tags}/>
    </header>
    <div className="article-content">
      {post.cover && <figure className="article-figure article-cover"><img src={post.cover} alt={post.coverAlt} decoding="async" fetchPriority="high"/></figure>}
      <Markdown remarkPlugins={[remarkGfm, remarkInlineTextSize, remarkMarkdownAlerts]} rehypePlugins={[rehypeSlug, rehypeHighlight]} skipHtml components={{
        pre: CodeBlock,
        p: CaptionedParagraph,
        blockquote: MarkdownBlockquote,
        img: ({node, ...props}) => <img {...props} loading="lazy" decoding="async"/>,
        table: ({node, ...props}) => <div className="table-scroll"><table {...props}/></div>,
      }}>{post.body}</Markdown>
    </div>
    <footer className="article-footer"><a className="back-link" href="/blog/"><ArrowLeft size={16}/> All posts</a></footer>
  </article>;
}

export default function App() {
  const [route, setRoute] = useState(() => ({
    search: window.location.search,
    instant: new URLSearchParams(window.location.search).has('post'),
  }));
  const currentSearch = useRef(route.search);
  const scrollRequest = useRef(route.instant && window.location.hash ? { hash: window.location.hash, focus: false } : null);
  const mainRef = useRef(null);
  const params = new URLSearchParams(route.search);
  const slug = params.get('post');
  const post = posts.find(item => item.slug === slug);

  function navigate(event) {
    const link = event.target.closest?.('a[href]');
    if (!shouldHandleBlogClick(event, link)) return;
    const destination = blogDestination(link.href, window.location.href);
    if (!destination) return;
    event.preventDefault();
    if (destination.href !== window.location.href) {
      window.history.pushState(null, '', destination.href);
    }
    currentSearch.current = destination.search;
    scrollRequest.current = { hash: destination.hash, focus: true };
    setRoute({ search: destination.search, instant: true });
  }

  useEffect(() => {
    function onPopState() {
      if (currentSearch.current === window.location.search) return;
      currentSearch.current = window.location.search;
      // The browser restores its saved scroll position on Back/Forward.
      scrollRequest.current = null;
      setRoute({ search: window.location.search, instant: true });
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useLayoutEffect(() => {
    const request = scrollRequest.current;
    scrollRequest.current = null;
    if (!request) return;
    if (request.focus) {
      const heading = mainRef.current?.querySelector('h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
    if (request.hash) {
      let id = request.hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* use the literal hash */ }
      const anchor = document.getElementById(id);
      if (anchor) { anchor.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    document.title = post ? post.title + ' — wardiusz.dev' : slug ? 'Post not found — wardiusz.dev' : 'Blog — wardiusz.dev';
    document.querySelector('meta[name="description"]')?.setAttribute('content', post?.description || 'Articles and development notes by Łukasz Wardecki.');
  }, [post, slug]);
  return <div className="blog-shell" data-instant-navigation={route.instant ? '' : undefined} onClick={navigate}>
    <SiteNav/>
    <main className="blog-main" ref={mainRef}>
      {slug && post ? <Article key={post.slug} post={post}/> : slug ? <section className="blog-heading blog-enter">
        <Prompt>cat posts/{slug}.md</Prompt><h1>{contentError ? 'Archive unavailable' : 'Post not found'}<span className="accent">.</span></h1><a className="back-link" href="/blog/"><ArrowLeft size={16}/> All posts</a>
      </section> : <Archive key={params.get('tag') || ''} initialTag={params.get('tag')}/>}
    </main>
    <footer className="blog-footer"><span>wardiusz.dev / blog</span><a href="/"><ArrowLeft size={14}/> Back to portfolio</a></footer>
  </div>;
}
