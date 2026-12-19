import { error } from '@sveltejs/kit';
import { POSTS } from '$lib/posts.js';

export const entries = () => POSTS.map((p) => ({ slug: p.slug }));

export function load({ params }) {
	const post = POSTS.find((p) => p.slug === params.slug);
	if (!post) error(404, 'Not found');
	return { post };
}
