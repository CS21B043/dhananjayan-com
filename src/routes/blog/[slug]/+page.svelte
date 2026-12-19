<script>
	import ThemeToggle from '$lib/ThemeToggle.svelte';
	import { fmtDate } from '$lib/posts.js';
	import { SITE, PERSON, jsonLd } from '$lib/seo.js';

	let { data } = $props();
	const p = $derived(data.post);
	const url = $derived(`${SITE}/blog/${p.slug}`);
	const ld = $derived({
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: p.title,
		description: p.summary,
		datePublished: p.date,
		url,
		mainEntityOfPage: url,
		image: `${SITE}/og.png`,
		author: { '@type': 'Person', '@id': PERSON['@id'], name: PERSON.name, url: SITE },
		isPartOf: { '@id': `${SITE}/blog#blog` },
		...(p.medium ? { sameAs: p.medium } : {})
	});
</script>

<svelte:head>
	<title>{p.title} · Dhananjayan Sudhakar</title>
	<meta name="description" content={p.summary} />
	<meta name="author" content="Dhananjayan Sudhakar" />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={p.title} />
	<meta property="og:description" content={p.summary} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content="{SITE}/og.png" />
	<meta property="article:published_time" content={p.date} />
	<meta name="twitter:card" content="summary_large_image" />
	{@html jsonLd(ld)}
</svelte:head>

<main class="page">
	<nav><a href="/blog">← all notes</a><span><a href="/?coin=work">dhananjayan</a><ThemeToggle /></span></nav>
	<article>
		<header>
			<time datetime={p.date}>{fmtDate(p.date)}</time>
			<h1>{p.title}</h1>
		</header>
		<div class="body">{@html p.html}</div>
		<footer>
			<p>
				Written by <a href="/work">Dhananjayan Sudhakar</a>.
				{#if p.medium}Also on <a href={p.medium} target="_blank" rel="noopener">Medium</a>.{/if}
			</p>
			<p><a href="/blog">More notes</a> · <a href="mailto:dev@dhananjayan.com">dev@dhananjayan.com</a></p>
		</footer>
	</article>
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
		margin: 64px 0 36px;
	}
	time {
		font: 12px ui-monospace, Menlo, monospace;
		color: var(--muted);
	}
	h1 {
		font: 400 clamp(32px, 5.4vw, 46px) / 1.12 'Iowan Old Style', Palatino, Georgia, serif;
		margin: 0.3em 0 0;
		text-wrap: balance;
	}
	.body {
		font: 400 19px/1.7 'Iowan Old Style', Palatino, Georgia, serif;
		color: var(--body);
		overflow-wrap: break-word;
	}
	.body :global(p) {
		margin: 0 0 1.2em;
	}
	.body :global(h2) {
		font: 600 24px/1.3 'Iowan Old Style', Palatino, Georgia, serif;
		color: var(--text);
		margin: 1.8em 0 0.6em;
	}
	.body :global(h3) {
		font: 600 19px/1.4 Inter, system-ui, sans-serif;
		margin: 1.6em 0 0.5em;
	}
	.body :global(a) {
		color: var(--accent);
	}
	.body :global(img),
	.body :global(video) {
		display: block;
		max-width: 100%;
		max-height: 85vh;
		width: auto;
		height: auto;
		margin: 1.6em auto;
		border-radius: 6px;
	}
	.body :global(blockquote) {
		margin: 1.4em 0;
		padding-left: 18px;
		border-left: 2px solid var(--accent);
		color: var(--soft);
	}
	.body :global(code) {
		font: 0.82em ui-monospace, 'SF Mono', Menlo, monospace;
		background: var(--code);
		padding: 0.12em 0.35em;
		border-radius: 4px;
	}
	.body :global(pre) {
		background: var(--code);
		border: 1px solid var(--rule);
		border-radius: 6px;
		padding: 14px 16px;
		overflow-x: auto;
		line-height: 1.5;
	}
	.body :global(pre code) {
		background: none;
		padding: 0;
	}
	.body :global(table) {
		display: block;
		overflow-x: auto;
		border-collapse: collapse;
		font: 14px/1.4 Inter, system-ui, sans-serif;
		margin: 1.4em 0;
	}
	.body :global(th),
	.body :global(td) {
		border-bottom: 1px solid var(--rule);
		padding: 8px 12px;
		text-align: left;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.body :global(th),
	.body :global(td:first-child) {
		white-space: normal;
		vertical-align: bottom;
	}
	.body :global(td:first-child) {
		min-width: 140px;
		vertical-align: middle;
	}
	@media (max-width: 600px) {
		.body {
			font-size: 18px;
			line-height: 1.65;
		}
	}
	footer {
		margin-top: 56px;
		padding-top: 20px;
		border-top: 1px solid var(--rule);
		font-size: 14px;
		color: var(--muted);
	}
	footer a {
		color: var(--text);
	}
</style>
