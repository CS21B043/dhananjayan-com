// Blog posts: one Markdown file per post in src/posts/<slug>.md, front matter on top.
// dhananjayan.com is the original; Medium copies are imported from here so Medium points its canonical back.
import { marked } from 'marked';

const files = import.meta.glob('/src/posts/*.md', { query: '?raw', import: 'default', eager: true });

function parse(raw) {
	const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	const meta = {};
	for (const line of (m ? m[1] : '').split('\n')) {
		const i = line.indexOf(':');
		if (i < 1) continue;
		let v = line.slice(i + 1).trim();
		if (/^".*"$/.test(v)) v = v.slice(1, -1);
		meta[line.slice(0, i).trim()] = v;
	}
	return { meta, body: m ? m[2] : raw };
}

/** Posts written here, newest first. `draft: true` keeps a post off the built site; `npm run dev` still shows drafts for review. */
export const POSTS = Object.entries(files)
	.map(([path, raw]) => {
		const { meta, body } = parse(raw);
		return {
			slug: path.split('/').pop().replace(/\.md$/, ''),
			title: meta.title,
			date: meta.date,
			summary: meta.summary ?? '',
			medium: meta.medium ?? '',
			draft: meta.draft === 'true',
			html: marked.parse(body)
		};
	})
	.filter((p) => !p.draft || import.meta.env.DEV)
	.sort((a, b) => b.date.localeCompare(a.date));

/** Older writing that lives elsewhere; listed on the index with an outbound link. */
export const ELSEWHERE = [
	{
		title: 'Can a model locate the world?',
		date: '2025-04-19',
		summary: 'An informal exploration of OpenAI o3 on GeoGuessr-style visual location tasks.',
		url: 'https://www.linkedin.com/feed/update/urn:li:activity:7319416368334876673/',
		where: 'LinkedIn'
	},
	{
		title: 'From 1 to a Useful Infinite Fraction',
		date: '2021-08-01',
		summary: 'An archived early essay about extending one useful result into an infinite fraction.',
		url: 'https://sdhanan.blogspot.com/2021/08/from-1-to-useful-infinite-fraction.html',
		where: 'Blogger'
	}
];

export const fmtDate = (d) =>
	new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
