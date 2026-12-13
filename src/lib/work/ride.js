import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const MARIGOLD = new THREE.Color('#ff8f1f');
const STEEL = new THREE.Color('#7fa6d9');
const BG = new THREE.Color('#06080d');
const UP = new THREE.Vector3(0, 1, 0);

const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);
const smooth = (a, b, x) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

function canvasTex(w, h, draw) {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

/** Text as a camera-facing sprite. height is in world units. */
function label(text, { height = 1, color = '#e9edf5', font = 'Inter, system-ui, sans-serif', weight = 600, glow = 0.9, plate = false } = {}) {
	const px = 128;
	const probe = document.createElement('canvas').getContext('2d');
	probe.font = `${weight} ${px}px ${font}`;
	const w = Math.ceil(probe.measureText(text).width + px * 0.4);
	const tex = canvasTex(w, px * 1.4, (g, W, H) => {
		if (plate) {
			g.fillStyle = 'rgba(6, 8, 13, 0.82)';
			g.beginPath();
			g.roundRect(4, 4, W - 8, H - 8, H * 0.3);
			g.fill();
		}
		g.font = `${weight} ${px}px ${font}`;
		g.textBaseline = 'middle';
		g.textAlign = 'center';
		g.fillStyle = color;
		g.fillText(text, W / 2, H / 2);
	});
	const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
	mat.color.setScalar(glow);
	const s = new THREE.Sprite(mat);
	s.scale.set((height * w) / (px * 1.4), height, 1);
	return s;
}

function glowLine(points, color, k = 2, opacity = 1) {
	const g = new THREE.BufferGeometry().setFromPoints(points);
	return new THREE.Line(g, new THREE.LineBasicMaterial({ color: hdr(color, k), transparent: opacity < 1, opacity }));
}

function projectCard(title, sub, lines) {
	return canvasTex(1280, 720, (g, W, H) => {
		const grad = g.createLinearGradient(0, 0, W, H);
		grad.addColorStop(0, '#141a26');
		grad.addColorStop(1, '#0a0d14');
		g.fillStyle = grad;
		g.fillRect(0, 0, W, H);
		g.fillStyle = '#ff8f1f';
		g.font = '600 34px ui-monospace, "SF Mono", Menlo, monospace';
		g.fillText(sub, 80, 120);
		g.fillStyle = '#eef2f8';
		g.font = '600 92px Inter, system-ui, sans-serif';
		g.fillText(title, 80, 230);
		g.font = '30px ui-monospace, "SF Mono", Menlo, monospace';
		lines.forEach((l, i) => {
			g.fillStyle = i % 3 === 0 ? '#7fa6d9' : '#8b94a6';
			g.fillText(l, 80, 340 + i * 52);
		});
	});
}

/** A logo or image on a transparent texture; svg is rasterised sharply. */
function imageTex(src, W, H) {
	const c = document.createElement('canvas');
	c.width = W;
	c.height = H;
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	const img = new Image();
	img.onload = () => {
		const k = Math.min(W / img.width, H / img.height);
		c.getContext('2d').drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
		tex.needsUpdate = true;
	};
	img.src = src;
	return tex;
}

function logoPlane(src, width, aspect, brightness = 1) {
	const m = new THREE.Mesh(
		new THREE.PlaneGeometry(width, width / aspect),
		new THREE.MeshBasicMaterial({ map: imageTex(src, 2048, Math.round(2048 / aspect)), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
	);
	m.material.color.setScalar(brightness);
	return m;
}

/** A document (portrait image) laid on a dark 16:9 card. Draws once the image arrives. */
function docCard(src, tilt = -0.03) {
	const c = document.createElement('canvas');
	c.width = 1280;
	c.height = 720;
	const g = c.getContext('2d');
	g.fillStyle = '#10151e';
	g.fillRect(0, 0, 1280, 720);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	const img = new Image();
	img.onload = () => {
		const h = 660,
			w = (img.width / img.height) * h;
		g.save();
		g.translate(640, 360);
		g.rotate(tilt);
		g.shadowColor = 'rgba(0,0,0,0.6)';
		g.shadowBlur = 40;
		g.drawImage(img, -w / 2, -h / 2, w, h);
		g.restore();
		tex.needsUpdate = true;
	};
	img.src = src;
	return tex;
}

/** CEWiT's mark, redrawn crisp for a dark scene (their published file is 143px). */
function cewitLogo() {
	return canvasTex(1200, 480, (g, W, H) => {
		const blue = '#7d9bff';
		g.strokeStyle = blue;
		g.lineWidth = 10;
		g.lineJoin = 'round';
		const base = 300,
			top = 70;
		g.beginPath();
		g.moveTo(40, base);
		g.lineTo(110, base);
		g.lineTo(140, top);
		g.lineTo(190, top);
		g.lineTo(215, 215);
		g.lineTo(W - 215, 215);
		g.lineTo(W - 190, top);
		g.lineTo(W - 140, top);
		g.lineTo(W - 110, base);
		g.lineTo(W - 40, base);
		g.stroke();
		g.fillStyle = '#eef2f8';
		g.textAlign = 'center';
		g.font = '700 150px Inter, "Helvetica Neue", Arial, sans-serif';
		g.letterSpacing = '18px';
		g.fillText('CEWiT', W / 2 + 9, 190);
		g.font = '600 76px Inter, "Helvetica Neue", Arial, sans-serif';
		g.letterSpacing = '30px';
		g.fillText('INDIA', W / 2 + 15, 330);
	});
}

function statCard() {
	return canvasTex(1280, 720, (g, W) => {
		g.fillStyle = '#10151e';
		g.fillRect(0, 0, W, 720);
		g.fillStyle = '#ff8f1f';
		g.font = '600 32px ui-monospace, "SF Mono", Menlo, monospace';
		g.fillText('C++ DEVELOPER INTERN · 5G CORE', 80, 130);
		g.fillStyle = '#8b94a6';
		g.font = '400 88px Inter, system-ui, sans-serif';
		g.fillText('800 Mbps', 80, 290);
		g.fillStyle = '#ff8f1f';
		g.fillText('→', 480, 290);
		g.fillStyle = '#eef2f8';
		g.font = '600 150px Inter, system-ui, sans-serif';
		g.fillText('10.5 Gbps', 80, 470);
		g.fillStyle = '#8b94a6';
		g.font = '36px Inter, system-ui, sans-serif';
		g.fillText("The RAN emulator's downlink, rebuilt on DPDK.", 80, 580);
	});
}

/** Sprint-lead pin: the three sprints as a small bar chart. */
function sprintCard() {
	return canvasTex(1280, 720, (g, W) => {
		g.fillStyle = '#10151e';
		g.fillRect(0, 0, W, 720);
		g.fillStyle = '#ff8f1f';
		g.font = '600 32px ui-monospace, "SF Mono", Menlo, monospace';
		g.fillText('SPRINT LEAD · ENTERPRISE BROWSER', 80, 120);
		g.fillStyle = '#eef2f8';
		g.font = '600 76px Inter, system-ui, sans-serif';
		g.fillText('Two weeks in the lead', 80, 215);
		const bars = [
			[35, 'before', '#5b6b82'],
			[78, 'my sprint', '#ff8f1f'],
			[13, 'after', '#5b6b82']
		];
		const base = 600,
			k = 3.3;
		bars.forEach(([v, name, col], i) => {
			const x = 120 + i * 300,
				h = v * k;
			g.fillStyle = col;
			g.fillRect(x, base - h, 150, h);
			g.fillStyle = i === 1 ? '#ffb36b' : '#c9d6ea';
			g.font = '600 56px Inter, system-ui, sans-serif';
			g.fillText(String(v), x + 10, base - h - 18);
			g.fillStyle = '#8b94a6';
			g.font = '28px ui-monospace, Menlo, monospace';
			g.fillText(name, x, base + 46);
		});
	});
}

/** Disagree-and-commit pin: the track forks, their call taken, my branch kept connected. */
function switchCard() {
	return canvasTex(1280, 720, (g, W) => {
		g.fillStyle = '#10151e';
		g.fillRect(0, 0, W, 720);
		g.fillStyle = '#ff8f1f';
		g.font = '600 32px ui-monospace, "SF Mono", Menlo, monospace';
		g.fillText('UPDATER ARCHITECTURE', 80, 120);
		g.fillStyle = '#eef2f8';
		g.font = '600 76px Inter, system-ui, sans-serif';
		g.fillText('Disagree. Commit.', 80, 215);
		g.lineCap = 'round';
		// main line: their call
		g.strokeStyle = '#ff8f1f';
		g.lineWidth = 10;
		g.beginPath();
		g.moveTo(90, 560);
		g.lineTo(1190, 560);
		g.stroke();
		// my alternative: forks off and rejoins
		g.strokeStyle = '#7fa6d9';
		g.lineWidth = 7;
		g.setLineDash([22, 16]);
		g.beginPath();
		g.moveTo(330, 560);
		g.bezierCurveTo(470, 360, 850, 360, 990, 560);
		g.stroke();
		g.setLineDash([]);
		// the switch lever
		g.fillStyle = '#ffb36b';
		g.beginPath();
		g.arc(330, 560, 18, 0, Math.PI * 2);
		g.fill();
		g.font = '30px ui-monospace, Menlo, monospace';
		g.fillStyle = '#ffb36b';
		g.fillText('their call: built', 520, 625);
		g.fillStyle = '#9cc2ff';
		g.fillText('my alternative, one switch away', 430, 345);
	});
}

export const PROJECTS = {
	dssv: {
		title: 'DSSV-Agent',
		kicker: 'Microsoft AI Agent Hackathon',
		text: 'A Java multi-agent system that writes personalised coding assignments, evaluates submissions and gives feedback, with a teacher kept in the loop.',
		image: '/work/dssv-demo-poster.jpg',
		extra: '/work/dssv-architecture.png',
		links: [
			['Watch the 3:24 demo', 'https://www.linkedin.com/feed/update/urn:li:activity:7335903385604239360/'],
			['Code on GitHub', 'https://github.com/CS21B043/AI-Agent-Hackathon']
		]
	},
	mcp: {
		title: 'Mini MCP Ecosystem',
		kicker: 'Model Context Protocol, from scratch',
		text: 'A Python MCP host, client, server and HTTP transport, solving code problems in an iterative loop on a laptop CPU.',
		image: '/work/mini-mcp-demo-poster.jpg',
		links: [['Watch the 40s demo', 'https://www.linkedin.com/feed/update/urn:li:activity:7316483308454825985/']]
	},
	harmonize: {
		title: 'Harmonize',
		kicker: 'Healthier developer communities',
		text: 'Toxicity detection, blurring, draft checking and positive rephrasing for developer communities. I trained the model and set up the server and HTTPS.',
		links: [['Installer on GitHub', 'https://github.com/CS21B043/install_harmonize']]
	},
	cewit: {
		title: 'DPDK RAN Emulator',
		kicker: 'CEWiT, IIT Madras Research Park · May – Jul 2024',
		text: "As a C++ developer intern on CEWiT's 5G Core team, I learnt 5G end to end (PDUs, QoS flows, network functions, core architecture) and then worked inside a large codebase, the RAN Emulator. I moved its downlink data path off the kernel network stack and onto DPDK, then removed bottleneck after bottleneck in the packet processing. Downlink throughput went from 800 Mbps to 10.5 Gbps.",
		image: '/work/cewit/report-p1.jpg',
		links: [
			['Read the report', '/work/cewit/report.pdf'],
			['Internship certificate', '/work/cewit/certificate.pdf']
		]
	},
	swift: {
		title: 'Swift interpreter',
		kicker: 'Lexer → parser → interpreter',
		text: 'A team-built interpreter for a subset of Swift, written in Python.',
		links: [['Code on GitHub', 'https://github.com/CS21B043/PM-INTERPRETER-TEAM9-SWIFT']]
	}
};

// stops are positions along the track; scroll progress p maps to track position p * RIDE_SPAN
export const RIDE_SPAN = 0.795;
export const STOPS = [0.0, 0.085, 0.205, 0.33, 0.445, 0.62, 0.78];

export class Ride {
	constructor(canvas, { onProject } = {}) {
		this.canvas = canvas;
		this.onProject = onProject;
		this.progress = 0;
		this.target = 0;
		this.updaters = [];
		this.clickables = [];
		this.pointer = new THREE.Vector2(9, 9);
		this.look = new THREE.Vector2();

		const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true }));
		r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
		r.toneMapping = THREE.ACESFilmicToneMapping;
		r.toneMappingExposure = 1.1;

		this.scene = new THREE.Scene();
		this.scene.background = BG;
		this.scene.fog = new THREE.FogExp2(BG, 0.022);
		this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

		this.composer = new EffectComposer(r);
		this.composer.addPass(new RenderPass(this.scene, this.camera));
		this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 0.8);
		this.composer.addPass(this.bloom);
		this.composer.addPass(new OutputPass());

		this.#world();
		this.#track();
		this.#stations();

		this.raycaster = new THREE.Raycaster();
		canvas.addEventListener('pointermove', (e) => {
			this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
			canvas.style.cursor = this.#pick() ? 'pointer' : '';
		});
		canvas.addEventListener('click', (e) => {
			// touch has no hover, so aim at the tap itself before picking
			this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
			const hit = this.#pick();
			if (hit) this.onProject?.(hit.userData.project);
			if (matchMedia('(hover: none)').matches) this.pointer.set(9, 9);
		});

		this.resize();
		this.ro = new ResizeObserver(() => this.resize());
		this.ro.observe(canvas);
		this.clock = new THREE.Clock();
		r.setAnimationLoop(() => this.#frame());
	}

	#pick() {
		this.raycaster.setFromCamera(this.pointer, this.camera);
		return this.raycaster.intersectObjects(this.clickables, false)[0]?.object;
	}

	resize() {
		const w = this.canvas.clientWidth,
			h = this.canvas.clientHeight;
		this.renderer.setSize(w, h, false);
		this.composer.setSize(w, h);
		this.bloom.resolution.set(w / 2, h / 2);
		this.camera.aspect = w / h;
		this.camera.fov = w / h < 0.9 ? 72 : 55;
		for (const o of this.wideOnly ?? []) o.visible = w / h >= 0.9;
		this.camera.updateProjectionMatrix();
	}

	#world() {
		const grid = new THREE.GridHelper(600, 240, '#1c2a40', '#111a28');
		grid.material.transparent = true;
		grid.material.opacity = 0.55;
		grid.position.y = -0.02;
		this.scene.add(grid);

		const n = 2500,
			pos = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			const a = Math.random() * Math.PI * 2,
				e = Math.random() * 0.5 + 0.04,
				d = 160;
			pos.set([Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d - 140], i * 3);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#aac4ff', size: 0.45, fog: false, transparent: true, opacity: 0.8 }));
		this.scene.add(stars);
	}

	#track() {
		const pts = [
			[0, 0], [-3, -25], [5, -52], [0, -80], [-7, -108], [3, -136], [0, -163], [0, -190], [0, -218], [0, -246], [0, -275] // dead straight from Endpoint AI into the sunrise
		].map(([x, z]) => new THREE.Vector3(x, 0, z));
		this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
		const N = 900;
		const left = [],
			right = [];
		for (let i = 0; i <= N; i++) {
			const { p, side } = this.frame(i / N);
			left.push(p.clone().addScaledVector(side, -0.55).setY(0.08));
			right.push(p.clone().addScaledVector(side, 0.55).setY(0.08));
		}
		const railMat = new THREE.MeshBasicMaterial({ color: hdr(MARIGOLD, 2.2) });
		for (const rail of [left, right]) {
			const c = new THREE.CatmullRomCurve3(rail);
			this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, N, 0.035, 6), railMat));
		}
		// sleepers
		const count = 230;
		const sleepers = new THREE.InstancedMesh(
			new THREE.BoxGeometry(1.5, 0.05, 0.12),
			new THREE.MeshBasicMaterial({ color: '#2a3446' }),
			count
		);
		const m = new THREE.Matrix4(),
			q = new THREE.Quaternion();
		for (let i = 0; i < count; i++) {
			const { p, tangent } = this.frame(i / count);
			q.setFromUnitVectors(new THREE.Vector3(0, 0, -1), tangent);
			m.compose(p.clone().setY(0.03), q, new THREE.Vector3(1, 1, 1));
			sleepers.setMatrixAt(i, m);
		}
		this.scene.add(sleepers);
	}

	frame(t) {
		t = Math.min(1, Math.max(0, t));
		const p = this.curve.getPointAt(t);
		const tangent = this.curve.getTangentAt(t).normalize();
		const side = new THREE.Vector3().crossVectors(tangent, UP).normalize();
		return { p, tangent, side };
	}

	/** world position beside the track at stop t */
	at(t, sideDist, y = 0, ahead = 0) {
		const { p, tangent, side } = this.frame(t);
		return p.addScaledVector(side, sideDist).addScaledVector(tangent, ahead).setY(y);
	}

	#stations() {
		this.focus = []; // [t, Vector3]
		this.fades = [];
		const S = STOPS;
		// everything added between two tag() calls belongs to one stop and fades with it
		let mark = this.scene.children.length;
		const tag = (t, before = 0.09, after = 0.06) => {
			const kids = this.scene.children.slice(mark);
			mark = this.scene.children.length;
			const mats = new Set();
			for (const k of kids)
				k.traverse((o) => {
					for (const m of [o.material].flat()) if (m) mats.add(m);
				});
			for (const m of mats) m.userData.base = { opacity: m.opacity, transparent: m.transparent };
			this.fades.push({ t, before, after, kids, mats: [...mats], f: -1 });
		};

		// 1 · IIT Tirupati: a wall of real campus photos, the hills behind every one
		{
			const t = S[1];
			const wall = new THREE.Group();
			wall.position.copy(this.at(t, -9, 0, 26));
			wall.lookAt(this.at(t, 0, 0));
			this.scene.add(wall);
			const photos = [
				// [file, aspect, x, y, width, tilt]
				['hero', 4 / 3, 0, 5.4, 9.4, 0],
				['entrance', 4 / 3, -7.6, 7.1, 4.6, 0.04],
				['lawn', 1080 / 625, -7.6, 3.2, 4.6, -0.03],
				['hostels', 4 / 3, 7.6, 7.1, 4.6, -0.04],
				['cse', 1280 / 590, 7.6, 3.4, 4.6, 0.03],
				['gate', 1024 / 538, 0, -0.1, 4.2, 0]
			];
			const loader = new THREE.TextureLoader();
			photos.forEach(([f, aspect, x, y, w, tilt], i) => {
				const h = w / aspect;
				const tex = loader.load(`/work/campus/${f}.jpg`);
				tex.colorSpace = THREE.SRGBColorSpace;
				tex.anisotropy = 8;
				const frame = new THREE.Group();
				const border = f === 'hero' ? 0.16 : 0.12;
				const back = new THREE.Mesh(
					new THREE.PlaneGeometry(w + border * 2, h + border * 2),
					new THREE.MeshBasicMaterial({ color: f === 'hero' ? '#f2e6d0' : '#e9e4da', side: THREE.DoubleSide })
				);
				const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
				pic.position.z = 0.01;
				pic.material.color.setScalar(0.88);
				back.material.color.multiplyScalar(0.55);
				frame.add(back, pic);
				frame.position.set(x, y + 1.6, Math.abs(x) * 0.18);
				frame.rotation.set(0, -x * 0.03, tilt);
				wall.add(frame);
				const y0 = frame.position.y;
				this.updaters.push((time) => (frame.position.y = y0 + Math.sin(time * 0.6 + i * 1.7) * 0.07));
			});
			// a warm glow behind the wall, like the campus lights against the hills
			const glow = new THREE.Sprite(
				new THREE.SpriteMaterial({
					map: canvasTex(256, 256, (g, W) => {
						const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
						r.addColorStop(0, 'rgba(255,170,90,0.35)');
						r.addColorStop(1, 'rgba(255,120,40,0)');
						g.fillStyle = r;
						g.fillRect(0, 0, W, W);
					}),
					transparent: true,
					depthWrite: false,
					blending: THREE.AdditiveBlending
				})
			);
			glow.scale.set(34, 20, 1);
			glow.position.set(0, 6, -1.5);
			wall.add(glow);
			const logo = logoPlane('/work/brands/iit-tirupati.png', 3.2, 260 / 156, 1);
			logo.position.set(0, 13.4, 0);
			wall.add(logo);
			const credit = label('photos: Wikimedia Commons, CC BY-SA 4.0 (IIT-T, Leom999, Nivu2004, Raghav Khandelwal)', { height: 0.2, color: '#6f7b90', weight: 400 });
			credit.position.set(0, -0.9, 0.2);
			wall.add(credit);
			this.focus.push([t, this.at(t, -1, 6.5, 26), this.at(t, -9, 6.5, 26)]);
		}

		// IIT Tirupati's project board, beside the hills
		this.#board(S[1], 11, 6.2, 25, 'BUILT AT IIT TIRUPATI', [
			['dssv', new THREE.TextureLoader().load(PROJECTS.dssv.image), 0.62],
			['mcp', new THREE.TextureLoader().load(PROJECTS.mcp.image), 0.62],
			['harmonize', projectCard('Harmonize', 'ML · SERVER · HTTPS', ['detect(toxicity)', '→ blur · check draft', '→ rephrase positively', 'model training + certs'])],
			['swift', projectCard('Swift interpreter', 'LEXER → PARSER → EVAL', ['let x = 40 + 2', 'print(x)', '// tokens → AST → result', '42'])]
		]);

		tag(S[1]);

		// 3 · CEWiT Chennai: the sea and a lighthouse
		{
			const t = S[2],
				c = this.at(t, -7, 0, 24);
			const waves = [];
			for (let r = 0; r < 12; r++) {
				const pts = Array.from({ length: 100 }, (_, i) => new THREE.Vector3(-18 + i * 0.36, 0, 0));
				const line = glowLine(pts, STEEL, 1.3 - r * 0.07);
				line.position.copy(c).add(new THREE.Vector3(0, 0.15, -r * 1.2 - 2));
				this.scene.add(line);
				waves.push([line, r]);
			}
			const { tangent } = this.frame(t);
			waves.forEach(([l]) => l.lookAt(l.position.clone().add(tangent)));
			this.updaters.push((time) => {
				for (const [line, r] of waves) {
					const p = line.geometry.attributes.position;
					for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(i * 0.35 + time * 1.6 + r * 0.9) * 0.18 + Math.sin(i * 0.11 - time) * 0.12);
					p.needsUpdate = true;
				}
			});
			const house = new THREE.Group();
			const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, 7, 24), new THREE.MeshBasicMaterial({ color: '#7d8798' }));
			tower.position.y = 3.5;
			const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.6, 24), new THREE.MeshBasicMaterial({ color: '#b3412b' }));
			band.position.y = 2.6;
			const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: hdr('#ffd9a0', 3) }));
			lamp.position.y = 7.4;
			const beam = new THREE.Mesh(
				new THREE.ConeGeometry(1.6, 14, 32, 1, true),
				new THREE.MeshBasicMaterial({ color: hdr('#ffd9a0', 0.9), transparent: true, opacity: 0.03, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
			);
			beam.rotation.z = Math.PI / 2;
			beam.position.x = 7;
			const pivot = new THREE.Group();
			pivot.position.y = 7.4;
			pivot.add(beam);
			house.add(tower, band, lamp, pivot);
			house.position.copy(c).addScaledVector(tangent, -1);
			this.scene.add(house);
			this.updaters.push((time) => (pivot.rotation.y = time * 0.8));
			const cl = new THREE.Mesh(
				new THREE.PlaneGeometry(4, 1.6),
				new THREE.MeshBasicMaterial({ map: cewitLogo(), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
			);
			cl.material.color.setScalar(0.95);
			cl.position.copy(this.at(t, 8, 8.4, 12));
			cl.lookAt(this.at(t, 0, 2.5));
			this.scene.add(cl);
			// the downlink: packets crossing the track, a trickle that becomes a flood
			{
				const N = 240;
				const from = this.at(t, -20, 0.7, 15),
					to = this.at(t, 20, 0.7, 15);
				const dir = to.clone().sub(from);
				const len = dir.length();
				dir.normalize();
				const stream = new THREE.InstancedMesh(
					new THREE.BoxGeometry(0.26, 0.045, 0.045),
					new THREE.MeshBasicMaterial({ color: hdr(MARIGOLD, 1.5) }),
					N
				);
				const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
				const seeds = Array.from({ length: N }, (_, i) => [Math.random(), (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.5, i / N]);
				this.scene.add(stream);
				const counter = document.createElement('canvas');
				counter.width = 1024;
				counter.height = 200;
				const cg = counter.getContext('2d');
				const ctex = new THREE.CanvasTexture(counter);
				ctex.colorSpace = THREE.SRGBColorSpace;
				const cs = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex, transparent: true, depthWrite: false }));
				cs.scale.set(4.6, 0.9, 1);
				cs.position.copy(this.at(t, 0.5, 2.4, 15));
				this.scene.add(cs);
				let shown = -1;
				const m = new THREE.Matrix4(),
					p = new THREE.Vector3(),
					one = new THREE.Vector3(1, 1, 1),
					zero = new THREE.Vector3(0, 0, 0);
				let offset = 0;
				this.updaters.push((time, prog) => {
					const k = smooth(t - 0.07, t - 0.004, prog * RIDE_SPAN);
					const gbps = 0.8 + (10.5 - 0.8) * k * k;
					const active = Math.round(N * (0.08 + 0.92 * (gbps / 10.5)));
					offset += (0.02 + gbps * 0.012) * 0.016;
					for (let i = 0; i < N; i++) {
						const [u0, dy, dz, rank] = seeds[i];
						const u = (u0 + offset * (0.9 + u0 * 0.2)) % 1;
						p.copy(from).addScaledVector(dir, u * len);
						p.y += dy;
						p.z += dz;
						m.compose(p, q, rank * N < active ? one : zero);
						stream.setMatrixAt(i, m);
					}
					stream.instanceMatrix.needsUpdate = true;
					const v = Math.round(gbps * 10) / 10;
					if (v !== shown) {
						shown = v;
						cg.clearRect(0, 0, 1024, 200);
						cg.textBaseline = 'middle';
						cg.fillStyle = '#ffb36b';
						cg.font = '600 112px ui-monospace, "SF Mono", Menlo, monospace';
						const txt = v < 1 ? `${Math.round(v * 1000)} Mbps` : `${v.toFixed(1)} Gbps`;
						cg.fillText(txt, 20, 96);
						const w = cg.measureText(txt).width;
						cg.fillStyle = '#7d8798';
						cg.font = '500 40px ui-monospace, Menlo, monospace';
						cg.fillText('downlink', 20 + w + 30, 112);
						ctex.needsUpdate = true;
					}
				});
			}
			this.#board(t, 8, 3.4, 12, 'AT CEWiT', [
				['cewit', docCard('/work/cewit/report-p1.jpg', -0.03), 0.55],
				['cewit', docCard('/work/cewit/certificate.jpg', 0.025), 0.55],
				['cewit', statCard(), 0.95]
			]);
			this.focus.push([t, this.at(t, 4.5, 3.4, 14), this.at(t, 8, 3.4, 12)]);
		}

		tag(S[2]);

		// 4 · SquareX: a small team in the brand's colours, one of them me
		{
			const t = S[3],
				c = this.at(t, 2, 4.4, 14);
			const VIOLET = new THREE.Color('#a78bfa'),
				CYAN = new THREE.Color('#5eead4');
			const nodes = [];
			const rnd = mulberry(4);
			for (let i = 0; i < 12; i++) {
				const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(2.2 + rnd() * 1.4);
				nodes.push(v);
			}
			const grp = new THREE.Group();
			nodes.forEach((v, i) => {
				const me = i === 0;
				const col = me ? MARIGOLD : i % 3 === 0 ? CYAN : VIOLET;
				const sph = new THREE.Mesh(new THREE.SphereGeometry(me ? 0.3 : 0.15, 16, 12), new THREE.MeshBasicMaterial({ color: hdr(col, me ? 4 : 2.2) }));
				sph.position.copy(v);
				grp.add(sph);
				if (me) this.updaters.push((time) => sph.scale.setScalar(1 + Math.sin(time * 3) * 0.15));
				nodes
					.map((o, j) => [o.distanceTo(v), j])
					.filter(([, j]) => j !== i)
					.sort((x, y) => x[0] - y[0])
					.slice(0, me ? 5 : 2)
					.forEach(([, j]) => grp.add(glowLine([v, nodes[j]], me ? MARIGOLD : VIOLET, me ? 1.4 : 0.6)));
			});
			// the cube from the SquareX mark, glowing at the heart of the team
			const cube = new THREE.Group();
			cube.add(
				new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshBasicMaterial({ color: hdr(CYAN, 0.5), transparent: true, opacity: 0.35, depthWrite: false })),
				new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 1.1, 1.1)), new THREE.LineBasicMaterial({ color: hdr(CYAN, 2.2) }))
			);
			grp.add(cube);
			grp.position.copy(c);
			this.scene.add(grp);
			this.updaters.push((time) => {
				grp.rotation.y = time * 0.15;
				cube.rotation.set(time * 0.4, time * 0.6, 0);
			});

			const face = this.at(t, 0, 2.2);
			const logo = logoPlane('/work/brands/squarex.png', 4.6, 500 / 165, 0.95);
			logo.position.copy(c).add(new THREE.Vector3(0, 4.3, 0));
			logo.lookAt(face);
			this.scene.add(logo);

			// what SquareX built: Browser Detection & Response
			const bdrTex = new THREE.TextureLoader().load('/work/brands/squarex-bdr.jpg');
			bdrTex.colorSpace = THREE.SRGBColorSpace;
			bdrTex.repeat.set(1, 0.86);
			bdrTex.offset.set(0, 0.07);
			const bdr = new THREE.Mesh(
				new THREE.PlaneGeometry(4.6, 4.6 * 0.6 * 0.86),
				new THREE.MeshBasicMaterial({ map: bdrTex, toneMapped: false, side: THREE.DoubleSide })
			);
			bdr.material.color.setScalar(0.9);
			bdr.position.copy(c).addScaledVector(this.frame(t).side, 5.4).add(new THREE.Vector3(0, -0.4, 2.5));
			bdr.lookAt(face);
			this.scene.add(bdr);
			const bdrLabel = label('Browser Detection & Response', { height: 0.42, color: '#c4b5fd', weight: 600, plate: true });
			bdrLabel.position.copy(bdr.position).add(new THREE.Vector3(0, 1.55, 0));
			this.scene.add(bdrLabel);

			// what I did there: backend first
			const { side } = this.frame(t);
			const roles = [
				['backend', 0.95, '#ffb36b', 1.15],
				['browser', 0.55, '#c4b5fd', 0.2],
				['updater · Omaha', 0.55, '#c4b5fd', -0.55],
				['quick exploratory builds', 0.55, '#5eead4', -1.3]
			];
			roles.forEach(([text, h, color, dy]) => {
				const l = label(text, { height: h, color, font: 'ui-monospace, Menlo, monospace', weight: h > 0.7 ? 700 : 500, plate: true });
				l.center.set(1, 0.5);
				l.position.copy(c).addScaledVector(side, -4.2).add(new THREE.Vector3(0, dy, 0));
				this.scene.add(l);
				(this.wideOnly ??= []).push(l);
			});
			// the tools, orbiting below
			['Python', 'Go', 'Rust', 'GCP', 'AWS'].forEach((name, i, all) => {
				const l = label(name, { height: 0.5, color: '#e9d5ff', font: 'ui-monospace, Menlo, monospace', weight: 600 });
				this.scene.add(l);
				this.updaters.push((time) => {
					const a = time * 0.35 + (i / all.length) * Math.PI * 2;
					l.position.copy(c).add(new THREE.Vector3(Math.cos(a) * 4.2, -3 + Math.sin(a * 2) * 0.15, Math.sin(a) * 2.4));
				});
			});
			this.focus.push([t, c.clone().addScaledVector(side, -0.6).setY(4), c.clone()]);
		}

		tag(S[3]);

		// 5 · Acquisition: the track passes into a much larger sphere
		{
			const t = S[4],
				c = this.at(t, 0, 4, 22);
			const sphere = new THREE.LineSegments(
				new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(16, 3)),
				new THREE.LineBasicMaterial({ color: hdr('#4f8cff', 1.2), transparent: true, opacity: 0.35 })
			);
			sphere.position.copy(c);
			this.scene.add(sphere);
			this.updaters.push((time) => (sphere.rotation.y = time * 0.03));
			const zlogo = logoPlane('/work/brands/zscaler.svg', 8, 581 / 120, 0.95);
			zlogo.position.copy(c).setY(10.2);
			zlogo.lookAt(this.at(t, 0, 2));
			this.scene.add(zlogo);
		}

		// 6 · The stack: browser, endpoint, cloud
		{
			const t = S[4],
				c = this.at(t, 0, 0, 22);
			const ztb = new THREE.TextureLoader().load('/work/brands/zero-trust-browser.jpg');
			ztb.colorSpace = THREE.SRGBColorSpace;
			ztb.anisotropy = 8;
			const browser = new THREE.Mesh(
				new THREE.PlaneGeometry(6.6, 6.6 * (603 / 1080)),
				new THREE.MeshBasicMaterial({ map: ztb, toneMapped: false, side: THREE.DoubleSide })
			);
			browser.material.color.setScalar(0.92);
			browser.position.copy(c).setY(4.6);
			browser.lookAt(this.at(t, 0, 1.7));
			this.scene.add(browser);
			const shield = new THREE.Mesh(
				new THREE.RingGeometry(3.85, 3.9, 128),
				new THREE.MeshBasicMaterial({ color: hdr('#7fd88f', 1.3), side: THREE.DoubleSide, transparent: true })
			);
			shield.position.copy(browser.position);
			shield.quaternion.copy(browser.quaternion);
			this.scene.add(shield);

			const { side } = this.frame(t);

			// cloud
			const cloud = new THREE.Group();
			for (let i = 0; i < 9; i++) {
				const b = new THREE.Mesh(
					new THREE.IcosahedronGeometry(0.9 + (i % 3) * 0.3, 1),
					new THREE.MeshBasicMaterial({ color: hdr(STEEL, 1.4), wireframe: true, transparent: true, opacity: 0.6 })
				);
				b.position.set((i - 4) * 0.8, Math.sin(i * 1.7) * 0.5, Math.cos(i * 2.3) * 0.6);
				cloud.add(b);
			}
			cloud.position.copy(this.at(t, 9, 7, 26));
			this.scene.add(cloud);
			const cl = label('AWS · GCP', { height: 0.7, color: '#9cc2ff' });
			cl.position.copy(cloud.position).setY(11);
			this.scene.add(cl);

			['Rust', 'Go', 'Python'].forEach((lang, i) => {
				const l = label(lang, { height: 0.55, color: '#ffb36b', font: 'ui-monospace, Menlo, monospace', weight: 600, glow: 1 });
				this.scene.add(l);
				this.updaters.push((time) => {
					const a = time * 0.5 + (i * Math.PI * 2) / 3;
					l.position.copy(browser.position).add(new THREE.Vector3(Math.cos(a) * 5.2, -2.6 + Math.sin(a * 1.3) * 0.3, Math.sin(a) * 2.6));
				});
			});

			// threats: red packets fly at the browser and get neutralised
			const n = 14;
			const packets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), n);
			this.scene.add(packets);
			const red = hdr('#ff3b3b', 4),
				green = hdr('#7fd88f', 3);
			const src = browser.position.clone().addScaledVector(side, -24).setY(8);
			const mtx = new THREE.Matrix4();
			const tmp = new THREE.Vector3();
			this.updaters.push((time) => {
				let hit = 0;
				for (let i = 0; i < n; i++) {
					const ph = (time * 0.35 + i / n) % 1;
					const blocked = ph > 0.72;
					const from = src.clone().add(new THREE.Vector3(Math.sin(i * 7) * 6, Math.cos(i * 3) * 3, Math.cos(i * 5) * 6));
					tmp.lerpVectors(from, browser.position, Math.min(ph / 0.72, 1) * 0.86);
					if (blocked) {
						tmp.y += (ph - 0.72) * 6;
						hit = Math.max(hit, 1 - (ph - 0.72) / 0.28);
					}
					mtx.makeScale(1, 1, 1).setPosition(tmp);
					packets.setMatrixAt(i, mtx);
					packets.setColorAt(i, blocked ? green : red);
				}
				packets.instanceMatrix.needsUpdate = true;
				packets.instanceColor.needsUpdate = true;
				shield.material.opacity = (0.2 + hit * 0.6) * browser.material.opacity;
			});
			this.focus.push([t, browser.position.clone().setY(5.6), browser.position.clone().setY(5.6)]);
		}

		// two smaller Zscaler stories, pinned on a board across from the cloud
		this.#board(S[4], -9.5, 4.2, 20, 'AT ZSCALER', [
			[null, sprintCard(), 0.95],
			[null, switchCard(), 0.95]
		]);

		tag(S[4], 0.12, 0.05);

		// Endpoint AI Security: the team I joined next
		{
			const t = S[5];
			const load = (src) => {
				const tx = new THREE.TextureLoader().load(src);
				tx.colorSpace = THREE.SRGBColorSpace;
				tx.anisotropy = 8;
				return tx;
			};
			// laptop showing the top of the real AI Insights view
			const lap = new THREE.Group();
			const top = load('/work/brands/endpoint-ai.png');
			const SW = 3.6,
				SH = SW * (558 / 1080);
			const lid = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: top, toneMapped: false, side: THREE.DoubleSide }));
			lid.material.color.setScalar(0.85);
			lid.position.set(0, 0.1 + SH / 2, -0.75);
			lid.rotation.x = -0.2;
			const bezel = new THREE.Mesh(new THREE.PlaneGeometry(SW + 0.16, SH + 0.16), new THREE.MeshBasicMaterial({ color: '#1a2130', side: THREE.DoubleSide }));
			bezel.position.copy(lid.position).add(new THREE.Vector3(0, 0, -0.02));
			bezel.rotation.x = -0.2;
			const base = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.08, 2.2), new THREE.MeshBasicMaterial({ color: '#3a4558' }));
			lap.add(bezel, lid, base);
			lap.position.copy(this.at(t, 4.6, 0.6, 11));
			lap.lookAt(this.at(t, 0, 1.6));
			this.scene.add(lap);
			const apLabel = label('Endpoint AI Security', { height: 0.5, color: '#ffb36b', weight: 600, plate: true });
			apLabel.position.copy(lap.position).add(new THREE.Vector3(0, SH + 1.0, 0));
			this.scene.add(apLabel);

			// the full attack chain, as a tall scroll of paper floating to the left
			const chain = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1 * (2048 / 1084)), new THREE.MeshBasicMaterial({ map: load('/work/brands/eais-attack-chain.jpg'), toneMapped: false, side: THREE.DoubleSide }));
			chain.material.color.setScalar(0.62);
			chain.position.copy(this.at(t, -4.6, 3.6, 13));
			chain.lookAt(this.at(t, 0, 2.4));
			this.scene.add(chain);
			const chainLabel = label('attack chains · analysed by Claude Mythos 5.1', { height: 0.3, color: '#c9d6ea', weight: 500, plate: true });
			chainLabel.position.copy(chain.position).add(new THREE.Vector3(0, 3.3, 0));
			this.scene.add(chainLabel);
			const y0 = chain.position.y;
			this.updaters.push((time) => (chain.position.y = y0 + Math.sin(time * 0.7) * 0.08));

			this.focus.push([t, this.at(t, 0.6, 3.2, 13)]);
		}

		tag(S[5]);

		// 10 · Next: sunrise at the end of the line
		{
			const t = STOPS[STOPS.length - 1] + 0.065; // sun sits just past the last stop
			const c = this.at(t, 0, 3, 60);
			const sun = new THREE.Sprite(
				new THREE.SpriteMaterial({
					map: canvasTex(512, 512, (g, W) => {
						const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
						r.addColorStop(0, 'rgba(255,220,160,1)');
						r.addColorStop(0.25, 'rgba(255,150,50,0.9)');
						r.addColorStop(0.6, 'rgba(255,90,30,0.25)');
						r.addColorStop(1, 'rgba(255,60,20,0)');
						g.fillStyle = r;
						g.fillRect(0, 0, W, W);
					}),
					fog: false,
					transparent: true,
					depthWrite: false,
					blending: THREE.AdditiveBlending
				})
			);
			sun.material.color.setScalar(2.2);
			sun.scale.setScalar(70);
			sun.position.copy(c);
			this.scene.add(sun);
			this.sun = sun;
			this.focus.push([S[S.length - 1], c.clone().setY(4)]);
		}
	}

	/** A floating board of clickable screens beside the track. items: [id, texture, brightness] */
	#board(t, sideDist, y, ahead, title, items) {
		const base = this.at(t, sideDist, y, ahead);
		const wall = new THREE.Group();
		wall.position.copy(base);
		wall.lookAt(this.at(t, 0, 1.7));
		this.scene.add(wall);
		const W = 3.7,
			H = W * 0.5625,
			gap = 0.35;
		const cols = 2,
			rows = Math.ceil(items.length / cols);
		const bw = cols * W + (cols + 1) * gap,
			bh = rows * H + (rows + 1) * gap;
		const back = new THREE.Mesh(
			new THREE.PlaneGeometry(bw, bh),
			new THREE.MeshBasicMaterial({ color: '#0b111c', transparent: true, opacity: 0.72, side: THREE.DoubleSide })
		);
		back.position.z = -0.08;
		const edge = new THREE.LineSegments(
			new THREE.EdgesGeometry(new THREE.PlaneGeometry(bw, bh)),
			new THREE.LineBasicMaterial({ color: hdr(STEEL, 1.3) })
		);
		edge.position.z = -0.07;
		wall.add(back, edge);
		const head = label(title, { height: 0.5, color: '#ffb36b', font: 'ui-monospace, Menlo, monospace', weight: 600 });
		head.position.set(0, bh / 2 + 0.55, 0);
		wall.add(head);
		items.forEach(([id, tex, bright = 0.85], i) => {
			tex.colorSpace = THREE.SRGBColorSpace;
			const pane = new THREE.Mesh(
				new THREE.PlaneGeometry(W, H),
				new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide })
			);
			pane.material.color.setScalar(bright);
			pane.userData.project = id;
			const c = i % cols,
				r = Math.floor(i / cols);
			const inRow = Math.min(cols, items.length - r * cols);
			const rowShift = ((cols - inRow) * (W + gap)) / 2;
			pane.position.set(-bw / 2 + gap + W / 2 + c * (W + gap) + rowShift, bh / 2 - gap - H / 2 - r * (H + gap), 0);
			wall.add(pane);
			if (id) this.clickables.push(pane); // id-less panes are display only
		});
		const y0 = base.y;
		this.updaters.push((time) => (wall.position.y = y0 + Math.sin(time * 0.8 + t * 40) * 0.08));
	}

	setTarget(p) {
		this.target = Math.min(1, Math.max(0, p));
	}

	#frame() {
		const dt = Math.min(this.clock.getDelta(), 1 / 30);
		const time = this.clock.elapsedTime;
		this.progress += (this.target - this.progress) * Math.min(1, dt * 3.2);
		const p = this.progress;
		const ride = Math.max(0.002, p * RIDE_SPAN);
		this.ride = ride;

		const { p: pos } = this.frame(ride);
		const cam = this.camera;
		cam.position.copy(pos).setY(1.7 + Math.sin(time * 1.3) * 0.03);

		const ahead = this.frame(ride + 0.03).p.setY(1.5);
		let wsum = 0;
		const focus = new THREE.Vector3();
		const portrait = this.camera.aspect < 0.9;
		for (const [t, wide, narrow] of this.focus) {
			const f = portrait && narrow ? narrow : wide;
			const w = smooth(0.06, 0.0, Math.abs(ride - t));
			if (w > 0) {
				focus.addScaledVector(f, w);
				wsum += w;
			}
		}
		const target = ahead.clone();
		if (wsum > 0) target.lerp(focus.divideScalar(wsum), Math.min(1, wsum) * 0.82);
		this.look.lerp(this.pointer.x < 5 ? this.pointer : new THREE.Vector2(), 0.04);
		this.smoothTarget ??= target.clone();
		this.smoothTarget.lerp(target, Math.min(1, dt * 2.5));
		cam.lookAt(this.smoothTarget);
		cam.rotateY(-this.look.x * 0.08);
		cam.rotateX(this.look.y * 0.05);

		this.scene.fog.density = 0.022 - smooth(0.85, 0.95, ride) * 0.012;
		this.sun.material.opacity = 0.06 + smooth(RIDE_SPAN - 0.15, RIDE_SPAN - 0.03, ride) * 0.94;
		for (const fd of this.fades) {
			const f = smooth(fd.t - fd.before, fd.t - fd.before * 0.45, ride) * (1 - smooth(fd.t + fd.after * 0.5, fd.t + fd.after, ride));
			if (Math.abs(f - fd.f) < 0.002) continue;
			fd.f = f;
			for (const k of fd.kids) k.visible = f > 0.002;
			for (const m of fd.mats) {
				const b = m.userData.base;
				m.transparent = f < 0.999 ? true : b.transparent;
				m.opacity = b.opacity * f;
				m.needsUpdate = true;
			}
		}
		for (const u of this.updaters) u(time, p);
		this.composer.render();
	}

	dispose() {
		this.renderer.setAnimationLoop(null);
		this.ro.disconnect();
		this.renderer.dispose();
	}
}

function mulberry(a) {
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
