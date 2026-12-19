<script>
	import { onMount } from 'svelte';
	import { STOPS, RIDE_SPAN, PROJECTS } from '$lib/work/ride.js';
	import { MODIFIED, PERSON, SITE, jsonLd } from '$lib/seo.js';
	const SCHEMA = jsonLd({
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		url: `${SITE}/work`,
		name: 'Work · Dhananjayan Sudhakar',
		dateModified: MODIFIED,
		mainEntity: PERSON
	});

	const CAPTIONS = [
		{ kicker: 'Work', title: 'Walk me through your résumé.', line: 'Scroll to ride. Or press play and sit back.' },
		{ kicker: 'Tirupati · 2021 – 2025', title: 'IIT Tirupati', line: 'B.Tech, Computer Science & Engineering. A few things I built there:',
			projects: ['dssv', 'mcp', 'harmonize', 'swift']
		},
		{
			kicker: 'Chennai · May – Jul 2024',
			title: 'CEWiT, IIT Madras Research Park',
			line: "C++ developer intern on the 5G Core team. I rebuilt the RAN emulator's downlink on DPDK: 800 Mbps to 10.5 Gbps.",
			projects: ['cewit']
		},
		{
			kicker: 'Mohali · SquareX · Jan 2025 – Feb 2026',
			title: 'One of a dozen engineers',
			line: 'Backend first, plus the browser, our Omaha-based updater and a run of quick exploratory builds. Python, Go and Rust on GCP and AWS.'
		},
		{
			kicker: 'Mohali · Zscaler · Feb 2026 – now',
			title: 'Zero Trust Browser',
			line: 'SquareX was acquired by Zscaler, and our browser became the Zero Trust Browser: a Chromium-based enterprise browser. Rust, Go and Python on AWS and GCP.'
		},
		{
			kicker: 'Then',
			title: 'Endpoint AI Security',
			line: 'I moved to the team securing AI on the endpoint: the AI apps, agents and coding tools running on every device.'
		},
		{
			kicker: 'Next',
			title: 'The best stops are still ahead.',
			line: "I can't wait to see where this track takes me.",
			end: true
		}
	];

	let canvas;
	let ride;
	let progress = $state(0);
	let active = $state(0);
	let playing = $state(false);
	let project = $state(null);
	let loaded = $state(false);
	let touch = $state(false);

	const stopProgress = (i) => Math.min(1, STOPS[i] / RIDE_SPAN);
	const maxScroll = () => document.documentElement.scrollHeight - innerHeight;

	function onScroll() {
		progress = Math.min(1, Math.max(0, scrollY / maxScroll()));
		ride?.setTarget(progress);
		const pos = progress * RIDE_SPAN;
		let best = -1,
			bd = 0.045;
		STOPS.forEach((t, i) => {
			const d = Math.abs(pos - t);
			if (d < bd) {
				bd = d;
				best = i;
			}
		});
		if (progress > 0.985) best = STOPS.length - 1;
		active = best;
	}

	function goTo(i, smooth = true) {
		i = Math.max(0, Math.min(STOPS.length - 1, i));
		scrollTo({ top: stopProgress(i) * maxScroll(), behavior: smooth ? 'smooth' : 'instant' });
	}

	function nearestIndex() {
		const pos = progress * RIDE_SPAN;
		let idx = 0;
		STOPS.forEach((t, i) => {
			if (t <= pos + 0.005) idx = i;
		});
		return idx;
	}

	function next() {
		stopPlay();
		goTo(nearestIndex() + 1);
	}
	function prev() {
		stopPlay();
		const pos = progress * RIDE_SPAN;
		const i = nearestIndex();
		goTo(Math.abs(STOPS[i] - pos) > 0.01 ? i : i - 1);
	}

	function onKey(e) {
		if (project) {
			if (e.key === 'Escape') project = null;
			return;
		}
		if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(e.key)) {
			e.preventDefault();
			next();
		} else if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) {
			e.preventDefault();
			prev();
		}
	}

	// autoplay: glide between stops, pause at each one
	let raf;
	function togglePlay() {
		playing = !playing;
		if (!playing) return cancelAnimationFrame(raf);
		if (progress > 0.99) scrollTo({ top: 0, behavior: 'instant' });
		let pauseUntil = 0;
		let lastStop = -1;
		let last = performance.now();
		const step = (now) => {
			if (!playing) return;
			const dt = Math.min(50, now - last);
			last = now;
			if (now > pauseUntil) {
				const y = scrollY + maxScroll() * 0.000045 * dt;
				scrollTo({ top: y, behavior: 'instant' });
				if (active >= 0 && active !== lastStop && Math.abs(progress * RIDE_SPAN - STOPS[active]) < 0.004) {
					lastStop = active;
					pauseUntil = now + (CAPTIONS[active].line.length > 70 ? 3600 : 2400);
				}
				if (progress >= 0.999) playing = false;
			}
			raf = requestAnimationFrame(step);
		};
		raf = requestAnimationFrame(step);
	}
	const stopPlay = () => {
		if (playing) {
			playing = false;
			cancelAnimationFrame(raf);
		}
	};

	onMount(() => {
		let disposed = false;
		touch = matchMedia('(hover: none)').matches;
		import('$lib/work/ride.js').then(({ Ride }) => {
			if (disposed) return;
			ride = new Ride(canvas, { onProject: (id) => (project = PROJECTS[id]) });
			onScroll();
			loaded = true;
		});
		return () => {
			disposed = true;
			cancelAnimationFrame(raf);
			ride?.dispose();
		};
	});
</script>

<svelte:head>
	<title>Work · Dhananjayan Sudhakar</title>
	<meta
		name="description"
		content="The work story of Dhananjayan Sudhakar: IIT Tirupati, CEWiT (IIT Madras Research Park), SquareX and Zscaler (Zero Trust Browser, Endpoint AI Security)."
	/>
	<link rel="canonical" href="https://dhananjayan.com/work" />
	<meta property="og:type" content="profile" />
	<meta property="og:site_name" content="Dhananjayan Sudhakar" />
	<meta property="og:url" content="https://dhananjayan.com/work" />
	<meta property="og:title" content="Work · Dhananjayan Sudhakar" />
	<meta property="og:description" content="The work story of Dhananjayan Sudhakar: IIT Tirupati, CEWiT (IIT Madras Research Park), SquareX and Zscaler (Zero Trust Browser, Endpoint AI Security)." />
	<meta property="og:image" content="https://dhananjayan.com/og.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Work · Dhananjayan Sudhakar" />
	<meta name="twitter:description" content="The work story of Dhananjayan Sudhakar: IIT Tirupati, CEWiT (IIT Madras Research Park), SquareX and Zscaler (Zero Trust Browser, Endpoint AI Security)." />
	<meta name="twitter:image" content="https://dhananjayan.com/og.png" />
	{@html SCHEMA}
</svelte:head>

<svelte:window onscroll={onScroll} onkeydown={onKey} onwheel={stopPlay} ontouchstart={(e) => !e.target.closest?.('.play') && stopPlay()} />

<canvas bind:this={canvas} class:loaded aria-hidden="true"></canvas>
<div class="track-length" style="height: 950vh"></div>

<header>
	<a href="/?coin=work" class="back">← dhananjayan</a>
	<span class="where">Work</span>
	<button class="play" onclick={togglePlay} aria-pressed={playing}>
		{playing ? '❚❚ pause' : '▶ ride'}
	</button>
</header>

<nav class="stops" aria-label="Stops">
	{#each CAPTIONS as c, i (i)}
		<button
			class:on={active === i}
			class:past={progress * RIDE_SPAN > STOPS[i] + 0.01}
			onclick={() => {
				stopPlay();
				goTo(i);
			}}
			aria-label={c.title || c.kicker}
		>
			<span>{c.kicker}</span>
		</button>
	{/each}
</nav>

<div class="progress" style="transform: scaleX({progress})"></div>

{#each CAPTIONS as c, i (i)}
	<section class="caption" class:show={active === i} aria-hidden={active !== i}>
		<p class="kicker">{c.kicker}</p>
		{#if c.title}<h2>{c.title}</h2>{/if}
		{#if c.line}<p class="line">{touch ? c.line.replace('Scroll to ride', 'Swipe up to ride') : c.line}</p>{/if}
		{#if c.projects}
			<div class="projects">
				{#each c.projects as id (id)}
					<button onclick={() => (project = PROJECTS[id])}>{PROJECTS[id].title} <span>↗</span></button>
				{/each}
			</div>
		{/if}
		{#if c.end}
			<div class="cta">
				<a href="mailto:dev@dhananjayan.com" class="mail">dev@dhananjayan.com</a>
				<a href="https://www.linkedin.com/in/dhananjayan-sudhakar" target="_blank" rel="noopener">LinkedIn</a>
				<a href="https://github.com/CS21B043" target="_blank" rel="noopener">GitHub</a>
				<a href="/blog">Blog</a>
				<a href="/?coin=life" class="home">Turn the coin over →</a>
			</div>
		{/if}
	</section>
{/each}

{#if active === 0 && progress < 0.01}
	<p class="scroll-hint">{touch ? 'swipe up ↑' : 'scroll ↓'}</p>
{/if}

{#if project}
	<div class="modal" role="dialog" aria-modal="true" aria-label={project.title}>
		<button class="scrim" aria-label="Close" onclick={() => (project = null)}></button>
		<article>
			<button class="x" onclick={() => (project = null)} aria-label="Close">×</button>
			{#if project.image}<img src={project.image} alt="" />{/if}
			<p class="kicker">{project.kicker}</p>
			<h3>{project.title}</h3>
			<p>{project.text}</p>
			{#if project.extra}<img class="extra" src={project.extra} alt="Architecture diagram" />{/if}
			<div class="links">
				{#each project.links as [text, href] (href)}
					<a {href} target="_blank" rel="noopener">{text} ↗</a>
				{/each}
			</div>
		</article>
	</div>
{/if}

<!-- the whole story as plain text, for search engines and screen readers -->
<div class="sr">
	<h1>Dhananjayan Sudhakar: work</h1>
	{#each CAPTIONS as c, i (i)}
		<p>{c.kicker}. {c.title} {c.line}</p>
	{/each}
	<p>Email: dev@dhananjayan.com</p>
	<p>IIT Tirupati photos from Wikimedia Commons under CC BY-SA 4.0: “The mountain backdrop at night” by IIT-T; “Main Entrance, North Campus”, “IIT Tirupati Lawn Design” and “Department Block 2 (CSE and Electrical)” by Leom999; “IITT Hostels” by Nivu2004; “Main Gate, IITT” by Raghav Khandelwal.</p>
</div>

<style>
	:global(body) {
		background: #06080d;
	}
	canvas {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		height: 100dvh;
		opacity: 0;
		transition: opacity 1.2s ease;
	}
	canvas.loaded {
		opacity: 1;
	}
	header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: calc(env(safe-area-inset-top, 0px) + 20px) 28px 0;
		font-size: 13px;
		z-index: 3;
	}
	.back {
		color: #c9d1de;
		text-decoration: none;
	}
	.where {
		font: 500 11px ui-monospace, 'SF Mono', Menlo, monospace;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: #6f7b90;
	}
	.play {
		background: rgb(255 255 255 / 0.06);
		border: 1px solid rgb(255 255 255 / 0.12);
		color: #e8edf5;
		border-radius: 999px;
		padding: 7px 16px;
		font: 500 12px ui-monospace, 'SF Mono', Menlo, monospace;
		cursor: pointer;
		backdrop-filter: blur(10px);
	}
	.play[aria-pressed='true'] {
		color: #ffb36b;
		border-color: rgb(255 143 31 / 0.5);
	}
	.progress {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		height: 2px;
		background: linear-gradient(90deg, #ff8f1f, #ffcf8a);
		transform-origin: 0 50%;
		z-index: 3;
	}

	.stops {
		position: fixed;
		right: 22px;
		top: 50%;
		transform: translateY(-50%);
		display: flex;
		flex-direction: column;
		gap: 10px;
		z-index: 3;
	}
	.stops button {
		position: relative;
		width: 9px;
		height: 9px;
		padding: 0;
		border-radius: 50%;
		border: 1px solid #4a5568;
		background: transparent;
		cursor: pointer;
		transition: all 0.3s;
	}
	.stops button.past {
		background: #4a5568;
	}
	.stops button.on {
		background: #ff8f1f;
		border-color: #ff8f1f;
		box-shadow: 0 0 12px #ff8f1f;
	}
	.stops span {
		position: absolute;
		right: 20px;
		top: 50%;
		transform: translateY(-50%);
		white-space: nowrap;
		font: 11px ui-monospace, Menlo, monospace;
		color: #9aa6ba;
		opacity: 0;
		transition: opacity 0.2s;
		pointer-events: none;
	}
	.stops button:hover span {
		opacity: 1;
	}

	.caption {
		position: fixed;
		left: clamp(20px, 6vw, 96px);
		bottom: calc(env(safe-area-inset-bottom, 0px) + 9vh);
		max-width: min(560px, calc(100vw - 80px));
		opacity: 0;
		transform: translateY(14px);
		filter: blur(6px);
		transition:
			opacity 0.6s ease,
			transform 0.6s ease,
			filter 0.6s ease;
		pointer-events: none;
		z-index: 2;
		text-shadow: 0 2px 24px rgb(0 0 0 / 0.8);
	}
	.caption.show {
		opacity: 1;
		transform: none;
		filter: none;
		pointer-events: auto;
	}
	.kicker {
		margin: 0 0 10px;
		font: 500 12px ui-monospace, 'SF Mono', Menlo, monospace;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: #ff9d3d;
	}
	h2 {
		margin: 0 0 12px;
		font: 400 clamp(32px, 4.6vw, 58px) / 1.05 'Iowan Old Style', Palatino, Georgia, serif;
		color: #f3eee4;
	}
	.line {
		margin: 0;
		font-size: clamp(15px, 1.25vw, 17px);
		line-height: 1.55;
		color: #b8c2d3;
	}
	.cta {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 22px;
	}
	.cta a {
		color: #e8edf5;
		text-decoration: none;
		border: 1px solid rgb(255 255 255 / 0.18);
		border-radius: 999px;
		padding: 9px 18px;
		font-size: 14px;
		text-shadow: none;
		background: rgb(6 8 13 / 0.5);
	}
	.cta a.mail {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 13px;
	}
	.cta a.home {
		background: linear-gradient(180deg, #ffb057, #ff8f1f);
		color: #1a0f04;
		border: 0;
		font-weight: 600;
	}
	.projects {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 14px;
	}
	.projects button {
		border: 1px solid rgb(255 157 61 / 0.45);
		background: rgb(255 143 31 / 0.1);
		color: #ffd2a3;
		border-radius: 999px;
		padding: 8px 14px;
		font: 500 13px Inter, system-ui, sans-serif;
		cursor: pointer;
		text-shadow: none;
		transition: background 0.2s;
	}
	.projects button:hover {
		background: rgb(255 143 31 / 0.22);
	}
	.projects span {
		opacity: 0.6;
	}
	.scroll-hint {
		position: fixed;
		left: 50%;
		bottom: 3vh;
		transform: translateX(-50%);
		margin: 0;
		font: 12px ui-monospace, Menlo, monospace;
		color: #6f7b90;
		animation: bob 1.8s ease-in-out infinite;
		z-index: 2;
	}

	.modal {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		z-index: 10;
		padding: 16px;
	}
	.scrim {
		position: absolute;
		inset: 0;
		border: 0;
		background: rgb(3 5 9 / 0.7);
		backdrop-filter: blur(8px);
		cursor: pointer;
	}
	article {
		position: relative;
		width: min(640px, 100%);
		max-height: 88vh;
		overflow: auto;
		background: #0e131c;
		border: 1px solid rgb(255 255 255 / 0.1);
		border-radius: 16px;
		padding: 0 0 24px;
		box-shadow: 0 40px 100px -20px #000;
		animation: pop 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	article img {
		display: block;
		width: 100%;
		max-height: 340px;
		object-fit: cover;
		object-position: top;
		border-radius: 16px 16px 0 0;
	}
	article img.extra {
		border-radius: 10px;
		width: calc(100% - 48px);
		margin: 16px 24px 0;
		background: #fff;
	}
	article .kicker,
	article h3,
	article > p {
		margin-left: 24px;
		margin-right: 24px;
	}
	article .kicker {
		margin-top: 22px;
	}
	article h3 {
		margin-top: 0;
		margin-bottom: 8px;
		font: 400 34px/1.1 'Iowan Old Style', Palatino, Georgia, serif;
		color: #f3eee4;
	}
	article > p {
		color: #b8c2d3;
		line-height: 1.6;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin: 18px 24px 0;
	}
	.links a {
		color: #1a0f04;
		background: linear-gradient(180deg, #ffb057, #ff8f1f);
		text-decoration: none;
		font-weight: 600;
		font-size: 14px;
		padding: 9px 16px;
		border-radius: 999px;
	}
	.links a + a {
		background: rgb(255 255 255 / 0.08);
		color: #e8edf5;
	}
	.x {
		position: absolute;
		top: 10px;
		right: 12px;
		z-index: 1;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		border: 0;
		background: rgb(0 0 0 / 0.55);
		color: #fff;
		font-size: 20px;
		cursor: pointer;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	@keyframes bob {
		50% {
			transform: translate(-50%, 5px);
		}
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.96) translateY(10px);
		}
	}
	@media (max-width: 700px) {
		.stops {
			right: 6px;
			gap: 0;
		}
		.stops button {
			/* bigger invisible tap target around each small dot */
			width: 28px;
			height: 26px;
			border: 0;
			background: none !important;
			box-shadow: none !important;
		}
		.stops button::after {
			content: '';
			position: absolute;
			left: 50%;
			top: 50%;
			width: 8px;
			height: 8px;
			margin: -4px 0 0 -4px;
			border-radius: 50%;
			border: 1px solid #4a5568;
		}
		.stops button.past::after {
			background: #4a5568;
		}
		.stops button.on::after {
			background: #ff8f1f;
			border-color: #ff8f1f;
			box-shadow: 0 0 12px #ff8f1f;
		}
		.stops span {
			display: none;
		}
		header {
			padding-left: 20px;
			padding-right: 20px;
		}
		.caption::before {
			content: '';
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			height: 55vh;
			z-index: -1;
			background: linear-gradient(to top, rgb(6 8 13 / 0.92) 35%, transparent);
			pointer-events: none;
		}
		h2 {
			font-size: 30px;
		}
		.caption {
			left: 20px;
			bottom: calc(env(safe-area-inset-bottom, 0px) + 7vh);
			max-width: calc(100vw - 56px);
		}
	}
</style>
