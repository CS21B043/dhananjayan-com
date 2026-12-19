import { POSTS } from '$lib/posts.js';
import { SITE, MODIFIED } from '$lib/seo.js';

export const prerender = true;

export function GET() {
	const day = MODIFIED.slice(0, 10);
	const urls = [
		[`${SITE}/`, day],
		[`${SITE}/work`, day],
		[`${SITE}/blog`, POSTS[0]?.date ?? day],
		...POSTS.map((p) => [`${SITE}/blog/${p.slug}`, p.date])
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `  <url><loc>${u}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`;
	return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
