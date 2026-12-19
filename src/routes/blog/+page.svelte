<script>
	import ThemeToggle from '$lib/ThemeToggle.svelte';
	import { POSTS, ELSEWHERE, fmtDate } from '$lib/posts.js';
	import { SITE, PERSON, jsonLd } from '$lib/seo.js';

	const items = [
		...POSTS.map((p) => ({ ...p, href: `/blog/${p.slug}` })),
		...ELSEWHERE.map((e) => ({ ...e, href: e.url, external: true }))
	].sort((a, b) => b.date.localeCompare(a.date));

	const ld = {
		'@context': 'https://schema.org',
		'@type': 'Blog',
		'@id': `${SITE}/blog#blog`,
		name: 'Dhananjayan Sudhakar · Blog',
		url: `${SITE}/blog`,
		author: { '@id': PERSON['@id'] },
		blogPost: POSTS.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}/blog/${p.slug}`, datePublished: p.date }))
	};
</script>

<svelte:head>
	<title>Blog · Dhananjayan Sudhakar</title>
	<meta name="description" content="Notes by Dhananjayan Sudhakar on AI, security, systems and performance." />
	<link rel="canonical" href="{SITE}/blog" />
	<link rel="alternate" type="application/rss+xml" title="Dhananjayan Sudhakar · Blog" href="{SITE}/blog/rss.xml" />
	<meta property="og:title" content="Blog · Dhananjayan Sudhakar" />
	<meta property="og:url" content="{SITE}/blog" />
	<meta property="og:image" content="{SITE}/og.png" />
	{@html jsonLd(ld)}
</svelte:head>

<main class="page">
	<nav><a href="/?coin=work">← dhananjayan</a><span><a href="/blog/rss.xml">RSS</a><ThemeToggle /></span></nav>
	<header>
		<p class="kicker">Blog</p>
		<h1>Notes</h1>
		<p class="lede">On AI, security, systems and making code fast.</p>
	</header>
	<ol>
		{#each items as it}
			<li>
				<time datetime={it.date}>{fmtDate(it.date)}</time>
				<a href={it.href} target={it.external ? '_blank' : undefined} rel={it.external ? 'noopener' : undefined}>
					<span class="t">{it.title}</span>{#if it.external}<span class="where">&nbsp;· {it.where} ↗</span>{/if}
				</a>
				<p>{it.summary}</p>
			</li>
		{/each}
	</ol>
</main>

<style>
	.page {
		max-width: 680px;
		margin: 0 auto;
		padding: 28px 16px 96px;
	}
	nav {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font: 500 12px ui-monospace, 'SF Mono', Menlo, monospace;
	}
	nav a {
		color: var(--muted);
		text-decoration: none;
	}
	nav a:hover {
		color: var(--accent);
	}
	header {
		margin: 72px 0 40px;
	}
	.kicker {
		font: 500 12px ui-monospace, 'SF Mono', Menlo, monospace;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--accent);
		margin: 0;
	}
	h1 {
		font: italic 400 clamp(40px, 7vw, 56px) / 1.05 'Iowan Old Style', Palatino, Georgia, serif;
		margin: 0.15em 0 0.2em;
	}
	.lede {
		color: var(--muted);
		margin: 0;
	}
	ol {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--rule);
	}
	li {
		padding: 22px 0;
		border-bottom: 1px solid var(--rule);
	}
	time {
		font: 12px ui-monospace, Menlo, monospace;
		color: var(--muted);
	}
	li a {
		display: block;
		margin: 6px 0 4px;
		color: var(--text);
		text-decoration: none;
	}
	.t {
		font: 400 22px/1.3 'Iowan Old Style', Palatino, Georgia, serif;
	}
	li a:hover .t {
		color: var(--accent);
	}
	.where {
		font-size: 13px;
		color: var(--muted);
	}
	li p {
		margin: 0;
		color: var(--soft);
		font-size: 15px;
		line-height: 1.55;
	}
</style>
