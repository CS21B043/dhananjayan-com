// Synthesised key sounds: no audio files to download.
let ctx;

function whenReady(play) {
	if (!ctx) return;
	if (ctx.state === 'running') play();
	else ctx.resume().then(play, () => {});
}

export function unlockAudio() {
	if (!ctx) {
		const AC = window.AudioContext || window.webkitAudioContext;
		if (!AC) return;
		ctx = new AC();
	}
	if (ctx.state === 'suspended') ctx.resume();
}

function noiseBurst(t, dur, freq, q, gain) {
	const len = Math.ceil(ctx.sampleRate * dur);
	const buf = ctx.createBuffer(1, len, ctx.sampleRate);
	const d = buf.getChannelData(0);
	for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
	const src = ctx.createBufferSource();
	src.buffer = buf;
	const bp = ctx.createBiquadFilter();
	bp.type = 'bandpass';
	bp.frequency.value = freq;
	bp.Q.value = q;
	const g = ctx.createGain();
	g.gain.value = gain;
	src.connect(bp).connect(g).connect(ctx.destination);
	src.start(t);
}

function thump(t, from, to, dur, gain) {
	const o = ctx.createOscillator();
	const g = ctx.createGain();
	o.frequency.setValueAtTime(from, t);
	o.frequency.exponentialRampToValueAtTime(to, t + dur);
	g.gain.setValueAtTime(gain, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	o.connect(g).connect(ctx.destination);
	o.start(t);
	o.stop(t + dur + 0.02);
}

export function keyClick() {
	whenReady(() => play_keyClick());
}

function play_keyClick() {
	const t = ctx.currentTime;
	const v = 0.8 + Math.random() * 0.4;
	noiseBurst(t, 0.025, 3200 * v, 1.2, 0.35);
	thump(t, 260 * v, 90, 0.05, 0.18);
	noiseBurst(t + 0.07, 0.02, 2400 * v, 1.5, 0.12); // upstroke
}

export function enterSlam() {
	whenReady(() => play_enterSlam());
}

function play_enterSlam() {
	const t = ctx.currentTime;
	noiseBurst(t, 0.05, 1800, 0.9, 0.6);
	thump(t, 180, 42, 0.32, 0.55);
	noiseBurst(t + 0.16, 0.03, 2600, 1.4, 0.18);
	// soft chime: install success
	[523.25, 783.99, 1046.5].forEach((f, i) => {
		const o = ctx.createOscillator();
		const g = ctx.createGain();
		o.type = 'sine';
		o.frequency.value = f;
		const s = t + 1.6 + i * 0.09;
		g.gain.setValueAtTime(0.0001, s);
		g.gain.exponentialRampToValueAtTime(0.06, s + 0.02);
		g.gain.exponentialRampToValueAtTime(0.0001, s + 1.4);
		o.connect(g).connect(ctx.destination);
		o.start(s);
		o.stop(s + 1.5);
	});
}

export function whoosh() {
	whenReady(() => play_whoosh());
}

function play_whoosh() {
	const t = ctx.currentTime;
	noiseBurst(t, 0.35, 700, 0.6, 0.12);
}
