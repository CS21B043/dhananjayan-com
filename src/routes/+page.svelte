<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { unlockAudio, keyClick, enterSlam, whoosh } from '$lib/opening/audio.js';
	import { MODIFIED, PERSON, SITE, jsonLd } from '$lib/seo.js';
	const SCHEMA = jsonLd({
		'@context': 'https://schema.org',
		'@graph': [
			{ ...PERSON, '@context': undefined },
			{ '@type': 'WebSite', '@id': `${SITE}/#website`, url: SITE, name: 'Dhananjayan Sudhakar', about: { '@id': `${SITE}/#person` } },
			{ '@type': 'ProfilePage', url: `${SITE}/`, mainEntity: { '@id': `${SITE}/#person` }, dateModified: MODIFIED }
		]
	});

	const COMMAND = 'pip install dhananjayan';
	const ROUTE = 'krishnagiri → vellore → iit-tirupati → chennai → mohali';
	// one Enter installs both: pip first, then npm types itself and follows
	const PIP_LOG = [
		['Collecting dhananjayan', ''],
		[`  Resolving ${ROUTE}`, 'dim'],
		['Successfully installed dhananjayan-1.0.0', 'ok']
	];
	const NPM = 'npm install dhananjayan';
	const NPM_LOG = [
		['added 1 package, found 0 vulnerabilities', 'ok'],
		['>>> dhananjayan.sides()', 'cmd'],
		["('work', 'life')", 'accent']
	];
	const FULL_LOG = [...PIP_LOG, [NPM, 'prompt'], ...NPM_LOG];

	let canvas;
	let terminal;
	let stage;
	let touch = $state(false);
	let phase = $state('booting'); // booting | typing | ready | installing | coin
	let typed = $state('');
	let log = $state([]);
	let face = $state('work');
	let typingToken = 0;

	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

	async function typeCommand() {
		const token = ++typingToken;
		phase = 'typing';
		stage?.setEnterReady(false);
		if (reduced()) typed = COMMAND;
		for (const ch of COMMAND.slice(typed.length)) {
			if (token !== typingToken) return;
			typed += ch;
			if (ch !== ' ') keyClick();
			await wait(ch === ' ' ? 170 : 55 + Math.random() * 75);
		}
		if (token !== typingToken) return;
		phase = 'ready';
		stage?.setEnterReady(true);
	}

	async function install() {
		if (phase !== 'ready' && phase !== 'typing') return;
		const token = ++typingToken;
		typed = COMMAND;
		phase = 'installing';
		stage.slam();
		enterSlam();
		for (const line of PIP_LOG) {
			await wait(230);
			if (token !== typingToken) return;
			log = [...log, line];
		}
		// npm types itself on a fresh prompt
		await wait(380);
		log = [...log, ['', 'prompt']];
		for (const ch of NPM) {
			if (token !== typingToken) return;
			log[log.length - 1] = [log[log.length - 1][0] + ch, 'prompt'];
			if (ch !== ' ') keyClick();
			await wait(reduced() ? 0 : 26 + Math.random() * 30);
		}
		for (const line of NPM_LOG) {
			await wait(line[1] === 'cmd' ? 420 : 240);
			if (token !== typingToken) return;
			log = [...log, line];
		}
		await wait(900);
		if (token !== typingToken) return;
		toCoin();
	}

	function toCoin() {
		typingToken++;
		phase = 'coin';
		whoosh();
		stage.toCoin();
	}

	function skip() {
		if (phase === 'coin') return;
		typed = COMMAND;
		log = FULL_LOG;
		toCoin();
	}

	function onKey(e) {
		unlockAudio();
		if (e.key === 'Enter') {
			e.preventDefault();
			if (phase === 'coin') return enter(face);
			install();
		} else if (e.key === 'Escape') {
			skip();
		} else if (phase === 'coin' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
			stage.turnTo(face === 'work' ? 'life' : 'work');
		}
	}

	function onPadKey() {
		unlockAudio();
		install();
	}

	function enter(side) {
		goto(`/${side}`);
	}

	onMount(() => {
		let disposed = false;
		import('$lib/opening/scene.js').then(({ Stage }) => {
			if (disposed) return;
			stage = new Stage(canvas, {
				onFaceChange: (f) => (face = f),
				onFaceClick: (f) => enter(f)
			});
			stage.onKeyClick = onPadKey;
			fit();
			// coming back from Work or Life (/?coin=work|life): skip the install and land on the coin
			const back = new URLSearchParams(location.search).get('coin');
			if (back === 'work' || back === 'life') {
				history.replaceState(history.state, '', '/');
				skip();
				if (back === 'life') wait(1700).then(() => stage?.turnTo('life'));
				return;
			}
			phase = 'typing';
			wait(700).then(() => typeCommand());
		});
		touch = matchMedia('(hover: none)').matches;
		const unlock = () => unlockAudio();
		addEventListener('pointerdown', unlock, { once: true });
		// tell the 3D pad how much of a tall screen the terminal takes, so it sits in the rest
		const fit = () => {
			if (!stage || !terminal) return;
			const r = terminal.getBoundingClientRect();
			stage.setReservedTop((r.bottom + 50) / innerHeight);
		};
		const ro = new ResizeObserver(fit);
		ro.observe(terminal);
		addEventListener('resize', fit);
		return () => {
			disposed = true;
			ro.disconnect();
			removeEventListener('resize', fit);
			stage?.dispose();
		};
	});
</script>

<svelte:head>
	<title>Dhananjayan Sudhakar</title>
	<meta
		name="description"
		content="Dhananjayan Sudhakar: Software engineer at Zscaler working on browser, endpoint and AI security. IIT Tirupati. pip install dhananjayan."
	/>
	<link rel="canonical" href="https://dhananjayan.com/" />
	<meta property="og:type" content="profile" />
	<meta property="og:site_name" content="Dhananjayan Sudhakar" />
	<meta property="og:url" content="https://dhananjayan.com/" />
	<meta property="og:title" content="Dhananjayan Sudhakar" />
	<meta property="og:description" content="Software engineer at Zscaler working on browser, endpoint and AI security. IIT Tirupati. pip install dhananjayan." />
	<meta property="og:image" content="https://dhananjayan.com/og.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Dhananjayan Sudhakar" />
	<meta name="twitter:description" content="Software engineer at Zscaler working on browser, endpoint and AI security. IIT Tirupati. pip install dhananjayan." />
	<meta name="twitter:image" content="https://dhananjayan.com/og.png" />
	{@html SCHEMA}
</svelte:head>

<svelte:window onkeydown={onKey} />

<main class:life={face === 'life' && phase === 'coin'}>
	<div class="bg"></div>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>

	<header>
		<span class="mark">Dhananjayan Sudhakar</span>
		{#if phase !== 'coin'}
			<button class="skip" onclick={skip}>skip intro {#if touch}→{:else}<kbd>esc</kbd>{/if}</button>
		{/if}
	</header>

	<section class="terminal" bind:this={terminal} class:gone={phase === 'coin'} aria-label="Install terminal">
		<div class="bar">
			<i></i><i></i><i></i>
			<span>dhananjayan — zsh — 80×24</span>
		</div>
		<div class="body" aria-live="polite">
			<div class="line">
				<span class="prompt">~</span>
				<span class="arrow">❯</span>
				<span>{typed}</span>{#if phase === 'typing' || phase === 'ready'}<span
						class="caret"
						class:blink={phase === 'ready'}
					></span>{/if}
			</div>
			{#each log as [text, kind], i (i)}
				{#if kind === 'prompt'}
					<div class="line"><span class="prompt">~</span> <span class="arrow">❯</span> <span>{text}</span></div>
				{:else}
					<div class="line {kind}">{text}</div>
				{/if}
			{/each}
		</div>
		<div class="hint" class:show={phase === 'ready'}>
			{#if touch}tap the big key to install me{:else}press <kbd>⏎</kbd> or the big key to install me{/if}
		</div>
	</section>

	<section class="coin-ui" class:show={phase === 'coin'} aria-hidden={phase !== 'coin'}>
		<p class="tag">Two sides. One person.</p>
		<div class="toggle" role="tablist">
			<button role="tab" aria-selected={face === 'work'} onclick={() => stage.turnTo('work')}>Work</button>
			<button role="tab" aria-selected={face === 'life'} onclick={() => stage.turnTo('life')}>Life</button>
		</div>
		<button class="go" onclick={() => enter(face)}>
			Enter {face === 'work' ? 'Work' : 'Life'} <span>→</span>
		</button>
		<p class="drag">{touch ? 'swipe the coin, or tap Work / Life' : 'drag the coin, or use ← →'} to turn me over</p>
	</section>

	<!-- who this is, as plain text, for search engines, AI assistants and screen readers -->
	<div class="sr">
		<h1>Dhananjayan Sudhakar</h1>
		<p>
			Software engineer at Zscaler, working on browser, endpoint and AI security: the Zero Trust Browser and Endpoint AI
			Security. Before that, an engineer at SquareX (January 2025 to February 2026), a C++ intern on the 5G Core team at
			CEWiT, IIT Madras Research Park, and a computer science student at IIT Tirupati (2021 to 2025).
		</p>
		<p>
			<a href="/work">Read the full work story</a> · <a href="mailto:dev@dhananjayan.com">dev@dhananjayan.com</a> ·
			<a href="https://www.linkedin.com/in/dhananjayan-sudhakar">LinkedIn</a> · <a href="https://github.com/CS21B043">GitHub</a> ·
			<a href="https://pypi.org/project/dhananjayan/">pip install dhananjayan</a>
		</p>
	</div>

	<noscript>
		<section class="fallback">
			<h1>Dhananjayan Sudhakar</h1>
			<p>Software engineer at Zscaler: browser, endpoint and AI security.</p>
			<p><a href="/work">Work</a> · <a href="/life">Life</a> · <a href="/blog">Blog</a></p>
		</section>
	</noscript>
</main>

<style>
	main {
		position: fixed;
		inset: 0;
		overflow: hidden;
		--glow: 255 143 31;
	}
	.bg {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(60% 55% at 68% 55%, rgb(var(--glow) / 0.13), transparent 70%),
			radial-gradient(120% 90% at 50% 120%, #1a1512, #0b0a09 60%);
		transition: background 0.8s ease;
	}
	main.life .bg {
		background:
			radial-gradient(55% 55% at 50% 50%, rgb(255 150 60 / 0.22), transparent 72%),
			radial-gradient(120% 90% at 50% 120%, #2a1a10, #0f0a07 60%);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
	}

	header {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: calc(env(safe-area-inset-top, 0px) + 22px) 28px 0;
		font-size: 13px;
		letter-spacing: 0.02em;
		color: #8d867a;
		pointer-events: none;
	}
	.mark {
		color: #d9d2c4;
	}
	.skip {
		pointer-events: auto;
		background: none;
		border: 0;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	kbd {
		font: 11px ui-monospace, 'SF Mono', Menlo, monospace;
		border: 1px solid #3a3530;
		border-radius: 5px;
		padding: 2px 6px;
		margin-left: 4px;
		color: #cfc7b8;
	}

	.terminal {
		position: absolute;
		left: 6vw;
		top: 50%;
		transform: translateY(-50%);
		width: min(560px, 44vw);
		border-radius: 12px;
		background: rgb(22 21 20 / 0.72);
		backdrop-filter: blur(18px) saturate(1.2);
		-webkit-backdrop-filter: blur(18px) saturate(1.2);
		border: 1px solid rgb(255 255 255 / 0.08);
		box-shadow:
			0 30px 80px -20px rgb(0 0 0 / 0.7),
			inset 0 1px 0 rgb(255 255 255 / 0.06);
		font: 14.5px/1.65 ui-monospace, 'SF Mono', Menlo, monospace;
		transition:
			opacity 0.7s ease,
			transform 0.9s cubic-bezier(0.6, 0, 0.2, 1);
	}
	.terminal.gone {
		opacity: 0;
		transform: translateY(-50%) translateX(-40px) scale(0.96);
		pointer-events: none;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 12px 14px;
		border-bottom: 1px solid rgb(255 255 255 / 0.06);
	}
	.bar i {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: #ff5f57;
	}
	.bar i:nth-child(2) {
		background: #febc2e;
	}
	.bar i:nth-child(3) {
		background: #28c840;
	}
	.bar span {
		flex: 1;
		text-align: center;
		margin-right: 52px;
		font-size: 12px;
		color: #7d776d;
	}
	.body {
		padding: 18px 20px 20px;
		min-height: 252px;
		color: #e8e2d6;
	}
	.line {
		white-space: pre-wrap;
		animation: in 0.25s ease both;
	}
	.line.dim {
		color: #847d71;
	}
	.line.ok {
		color: #7fd88f;
	}
	.line.cmd {
		color: #c9c1b2;
	}
	.line.accent {
		color: #ffa64d;
	}
	.prompt {
		color: #6fb7ff;
		margin-right: 6px;
	}
	.arrow {
		color: #ff8f1f;
		margin-right: 8px;
	}
	.caret {
		display: inline-block;
		width: 8px;
		height: 1.1em;
		margin-left: 2px;
		vertical-align: -3px;
		background: #ff8f1f;
	}
	.caret.blink {
		animation: blink 1.05s steps(1) infinite;
	}
	.hint {
		position: absolute;
		left: 0;
		top: calc(100% + 18px);
		font: 13px Inter, system-ui, sans-serif;
		color: #8d867a;
		opacity: 0;
		transition: opacity 0.6s ease 0.2s;
	}
	.hint.show {
		opacity: 1;
	}

	.coin-ui {
		position: absolute;
		left: 50%;
		bottom: calc(env(safe-area-inset-bottom, 0px) + 6vh);
		transform: translate(-50%, 20px);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 0.8s ease 1.2s,
			transform 0.8s ease 1.2s;
	}
	.coin-ui.show {
		opacity: 1;
		transform: translate(-50%, 0);
		pointer-events: auto;
	}
	.tag {
		margin: 0 0 4px;
		font: italic 400 26px/1.2 'Iowan Old Style', Palatino, Georgia, serif;
		color: #efe7d8;
	}
	.toggle {
		display: flex;
		gap: 4px;
		padding: 4px;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.06);
		border: 1px solid rgb(255 255 255 / 0.08);
	}
	.toggle button {
		border: 0;
		background: none;
		color: #a39b8e;
		font: 500 13px Inter, system-ui, sans-serif;
		padding: 7px 18px;
		border-radius: 999px;
		cursor: pointer;
		transition:
			background 0.3s,
			color 0.3s;
	}
	.toggle button[aria-selected='true'] {
		background: #efe7d8;
		color: #141210;
	}
	.go {
		border: 0;
		border-radius: 999px;
		padding: 13px 26px;
		font: 600 15px Inter, system-ui, sans-serif;
		color: #1a0f04;
		background: linear-gradient(180deg, #ffb057, #ff8f1f);
		box-shadow: 0 10px 30px -8px rgb(255 143 31 / 0.6);
		cursor: pointer;
		transition: transform 0.2s;
	}
	.go:hover {
		transform: translateY(-1px);
	}
	.go span {
		display: inline-block;
		transition: transform 0.2s;
	}
	.go:hover span {
		transform: translateX(3px);
	}
	.drag {
		margin: 0;
		font-size: 12px;
		color: #7d776d;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
	.fallback {
		position: absolute;
		inset: 0;
		padding: 15vh 8vw;
		background: #0b0a09;
	}

	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}

	@media (max-aspect-ratio: 9/10) {
		.terminal {
			left: 50%;
			top: calc(env(safe-area-inset-top, 0px) + 70px);
			transform: translateX(-50%);
			width: calc(100vw - 32px);
			font-size: 13px;
		}
		.terminal.gone {
			transform: translateX(-50%) translateY(-30px) scale(0.96);
		}
		.body {
			min-height: 0;
			height: 212px;
			padding: 12px 16px;
			line-height: 1.5;
			overflow: hidden;
			font-size: 12px;
		}
		.bar span {
			font-size: 11px;
		}
		.hint {
			left: 50%;
			transform: translateX(-50%);
			white-space: nowrap;
		}
		header {
			padding-left: 20px;
			padding-right: 20px;
		}
		.coin-ui {
			width: calc(100vw - 32px);
		}
		.tag {
			font-size: 22px;
		}
		.drag {
			text-align: center;
		}
	}
</style>
