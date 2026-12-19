<script>
	let { children } = $props();

	// Blog pages ship no Svelte JS (csr = false), so the theme switch is one small inline script:
	// it applies the saved choice before first paint (no flash) and handles clicks on [data-theme-toggle].
	// With no saved choice the page follows the system setting.
	const themeScript = `<script>(function(){var d=document.documentElement,k='theme';try{var s=localStorage.getItem(k);if(s)d.dataset.theme=s}catch(e){}
function cur(){return d.dataset.theme||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}
document.addEventListener('click',function(e){if(!e.target.closest('[data-theme-toggle]'))return;var t=cur()==='dark'?'light':'dark';d.dataset.theme=t;try{localStorage.setItem(k,t)}catch(e){}})})()<\/script>`;
</script>

<svelte:head>
	{@html themeScript}
	<meta name="color-scheme" content="dark light" />
</svelte:head>

<div class="blog">{@render children()}</div>

<style>
	:global(:root) {
		--bg: #0b0a09;
		--text: #ece6da;
		--body: #ddd6c9;
		--soft: #a39b8e;
		--muted: #8d867a;
		--rule: #24211d;
		--code: #17150f;
		--accent: #ff8f1f;
	}
	@media (prefers-color-scheme: light) {
		:global(:root:not([data-theme='dark'])) {
			--bg: #f7f3ea;
			--text: #1b1a17;
			--body: #2a2723;
			--soft: #5a554c;
			--muted: #6f6a60;
			--rule: #e1dacb;
			--code: #ede6d6;
			--accent: #b35400;
		}
	}
	:global(:root[data-theme='light']) {
		--bg: #f7f3ea;
		--text: #1b1a17;
		--body: #2a2723;
		--soft: #5a554c;
		--muted: #6f6a60;
		--rule: #e1dacb;
		--code: #ede6d6;
		--accent: #b35400;
	}
	:global(html:has(.blog)),
	:global(html:has(.blog) body) {
		background: var(--bg);
		color: var(--text);
	}
	.blog {
		min-height: 100vh;
		background: var(--bg);
		color: var(--text);
	}
	:global(.theme-toggle) {
		background: none;
		border: 0;
		padding: 4px;
		margin: -4px -4px -4px 14px;
		color: var(--muted);
		cursor: pointer;
		line-height: 0;
		vertical-align: middle;
	}
	:global(.theme-toggle:hover) {
		color: var(--accent);
	}
	:global(.theme-toggle .sun) {
		display: none;
	}
	@media (prefers-color-scheme: light) {
		:global(:root:not([data-theme='dark']) .theme-toggle .sun) {
			display: block;
		}
		:global(:root:not([data-theme='dark']) .theme-toggle .moon) {
			display: none;
		}
	}
	:global(:root[data-theme='light'] .theme-toggle .sun) {
		display: block;
	}
	:global(:root[data-theme='light'] .theme-toggle .moon) {
		display: none;
	}
</style>
