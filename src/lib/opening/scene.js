import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const U = 1.18; // key pitch
const GAP = 0.1;
const CAP_H = 0.6;
const INSET = 0.13;

const COLORS = {
	marigold: '#ff8f1f',
	ivory: '#efe9dc',
	graphite: '#1b1c1f',
	base: '#232427'
};

// [id, label, width(u), row, col(u), color, legendColor, legendStyle]
const KEYS = [
	['enter', 'dhananjayan', 3, 0, 0, COLORS.graphite, '#e9e4d8', 'name']
];

function capGeometry(w) {
	const width = w * U - GAP;
	const depth = U - GAP;
	const g = new RoundedBoxGeometry(width, CAP_H, depth, 6, 0.17);
	const p = g.attributes.position;
	const hw = width / 2,
		hd = depth / 2,
		hh = CAP_H / 2;
	for (let i = 0; i < p.count; i++) {
		const y = p.getY(i);
		const t = (y + hh) / CAP_H; // 0 bottom → 1 top
		const k = t * t * 0.85 + t * 0.15;
		const sx = (hw - INSET * k) / hw;
		const sz = (hd - INSET * k) / hd;
		p.setX(i, p.getX(i) * sx);
		p.setZ(i, p.getZ(i) * sz);
	}
	g.computeVertexNormals();
	return { geometry: g, topW: width - INSET * 2 - 0.12, topD: depth - INSET * 2 - 0.12 };
}

function legendTexture(label, topW, topD, color, style) {
	const ppu = 512;
	const c = document.createElement('canvas');
	c.width = Math.round(ppu * topW);
	c.height = Math.round(ppu * topD);
	const g = c.getContext('2d');
	g.fillStyle = color;
	if (style === 'name') {
		g.font = `500 ${c.height * 0.3}px "SF Pro Display", "Inter", system-ui, sans-serif`;
		g.textBaseline = 'middle';
		g.fillText(label, c.height * 0.2, c.height * 0.5);
		// return glyph
		g.font = `400 ${c.height * 0.3}px system-ui, sans-serif`;
		g.textAlign = 'right';
		g.globalAlpha = 0.55;
		g.fillText('⏎', c.width - c.height * 0.2, c.height * 0.52);
	} else {
		g.font = `600 ${c.height * 0.24}px "SF Mono", ui-monospace, Menlo, monospace`;
		g.textBaseline = 'top';
		g.fillText(label, c.height * 0.14, c.height * 0.12);
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

function faceTexture(side) {
	const S = 1024;
	const c = document.createElement('canvas');
	c.width = c.height = S;
	const g = c.getContext('2d');
	const cx = S / 2;
	const work = side === 'work';
	const grad = g.createRadialGradient(cx * 0.8, cx * 0.7, 40, cx, cx, cx);
	grad.addColorStop(0, work ? '#5a6b80' : '#f7b45a');
	grad.addColorStop(0.65, work ? '#2c3746' : '#c2662a');
	grad.addColorStop(1, work ? '#161c25' : '#6d2c12');
	g.fillStyle = grad;
	g.fillRect(0, 0, S, S);

	const emboss = (draw) => {
		g.save();
		g.translate(3, 3);
		g.globalAlpha = 0.55;
		g.strokeStyle = g.fillStyle = 'rgba(0,0,0,0.9)';
		draw();
		g.restore();
		g.save();
		g.translate(-2, -2);
		g.globalAlpha = 0.5;
		g.strokeStyle = g.fillStyle = work ? '#cfe0f5' : '#ffe6b8';
		draw();
		g.restore();
	};

	// rim rings
	for (const r of [0.97, 0.9, 0.62]) {
		emboss(() => {
			g.lineWidth = r === 0.62 ? 3 : 5;
			g.beginPath();
			g.arc(cx, cx, cx * r, 0, Math.PI * 2);
			g.stroke();
		});
	}

	// circular rim text
	const rim = work
		? 'DHANANJAYAN SUDHAKAR · SENIOR SDE · CYBERSECURITY · AI · '
		: 'KRISHNAGIRI · VELLORE · TIRUPATI · CHENNAI · MOHALI · ';
	emboss(() => {
		g.font = `600 ${S * 0.04}px "SF Pro Display", Inter, system-ui, sans-serif`;
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		const chars = [...rim];
		chars.forEach((ch, i) => {
			const a = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
			g.save();
			g.translate(cx + Math.cos(a) * cx * 0.795, cx + Math.sin(a) * cx * 0.795);
			g.rotate(a + Math.PI / 2);
			g.fillText(ch, 0, 0);
			g.restore();
		});
	});

	// motif
	emboss(() => {
		g.lineWidth = 2.5;
		if (work) {
			// circuit traces
			const rnd = mulberry(7);
			for (let i = 0; i < 26; i++) {
				const a = rnd() * Math.PI * 2;
				let x = cx + Math.cos(a) * cx * 0.58,
					y = cx + Math.sin(a) * cx * 0.58;
				g.beginPath();
				g.moveTo(x, y);
				for (let s = 0; s < 3; s++) {
					const dx = (rnd() - 0.5) * 120,
						dy = (rnd() - 0.5) * 120;
					if (rnd() > 0.5) x += dx;
					else y += dy;
					if (Math.hypot(x - cx, y - cx) > cx * 0.58) break;
					g.lineTo(x, y);
				}
				g.stroke();
				g.beginPath();
				g.arc(x, y, 6, 0, Math.PI * 2);
				g.fill();
			}
		} else {
			// kolam chain: a ring of dots, each wrapped by an interlocking loop
			const n = 22,
				r = cx * 0.47;
			for (let i = 0; i < n; i++) {
				const a = (i / n) * Math.PI * 2;
				const x = cx + Math.cos(a) * r,
					y = cx + Math.sin(a) * r;
				g.beginPath();
				g.arc(x, y, 5, 0, Math.PI * 2);
				g.fill();
				g.beginPath();
				g.arc(x, y, ((Math.PI * r) / n) * 1.25, 0, Math.PI * 2);
				g.stroke();
			}
		}
	});

	// title
	emboss(() => {
		g.font = `600 ${S * 0.15}px "Iowan Old Style", "Palatino", Georgia, serif`;
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(work ? 'WORK' : 'LIFE', cx, cx + S * 0.005);
	});

	const f = document.createElement('canvas');
	f.width = f.height = S;
	const fg = f.getContext('2d');
	fg.translate(cx, cx);
	fg.rotate(-Math.PI / 2);
	fg.drawImage(c, -cx, -cx);
	const t = new THREE.CanvasTexture(f);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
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

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class Stage {
	constructor(canvas, { onFaceChange, onFaceClick } = {}) {
		this.canvas = canvas;
		this.onFaceChange = onFaceChange;
		this.onFaceClick = onFaceClick;
		this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
		this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
		this.renderer.toneMappingExposure = 1.05;
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

		this.scene = new THREE.Scene();
		const pmrem = new THREE.PMREMGenerator(this.renderer);
		this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
		this.scene.environmentIntensity = 0.55;

		this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);

		this.#lights();
		this.#pad();
		this.#coin();

		this.pointer = new THREE.Vector2();
		this.look = new THREE.Vector2();
		this.clock = new THREE.Clock();
		this.tweens = [];
		this.phase = 'pad';
		this.shake = 0;
		this.raycaster = new THREE.Raycaster();

		this.#bindPointer();
		this.resize();
		this.ro = new ResizeObserver(() => this.resize());
		this.ro.observe(canvas);
		this.renderer.setAnimationLoop(() => this.#frame());
	}

	#lights() {
		const key = new THREE.DirectionalLight('#fff4e6', 3.2);
		key.position.set(-5, 11, 6);
		key.castShadow = true;
		key.shadow.mapSize.set(2048, 2048);
		key.shadow.camera.left = key.shadow.camera.bottom = -6;
		key.shadow.camera.right = key.shadow.camera.top = 6;
		key.shadow.radius = 6;
		key.shadow.normalBias = 0.02;
		this.scene.add(key);

		const rim = new THREE.DirectionalLight('#9ab8ff', 2.2);
		rim.position.set(6, 4, -7);
		this.scene.add(rim);

		const fill = new THREE.HemisphereLight('#ffe9d0', '#0b0a09', 0.35);
		this.scene.add(fill);

		this.glow = new THREE.PointLight(COLORS.marigold, 0, 4.5, 1.6);
		this.scene.add(this.glow);

		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(60, 60),
			new THREE.ShadowMaterial({ opacity: 0.55 })
		);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = -0.62;
		floor.receiveShadow = true;
		this.floor = floor;
		this.scene.add(floor);
	}

	#pad() {
		this.padGroup = new THREE.Group();
		this.scene.add(this.padGroup);

		const cols = 3,
			rows = 1;
		const bw = cols * U + 0.5,
			bd = rows * U + 0.5;
		const base = new THREE.Mesh(
			new RoundedBoxGeometry(bw, 0.62, bd, 6, 0.2),
			new THREE.MeshPhysicalMaterial({
				color: COLORS.base,
				metalness: 0.65,
				roughness: 0.42,
				clearcoat: 0.4,
				clearcoatRoughness: 0.5
			})
		);
		base.position.y = -0.31;
		base.castShadow = base.receiveShadow = true;
		this.padGroup.add(base);
		base.userData.keyId = 'enter'; // a tap anywhere on the pad installs
		this.padBase = base;

		const well = new THREE.Mesh(
			new RoundedBoxGeometry(bw - 0.28, 0.08, bd - 0.28, 4, 0.12),
			new THREE.MeshStandardMaterial({ color: '#0d0d0f', roughness: 0.9 })
		);
		well.position.y = 0.0;
		well.receiveShadow = true;
		this.padGroup.add(well);

		this.keys = {};
		const geoCache = {};
		for (const [id, label, w, row, col, color, legendColor, style] of KEYS) {
			geoCache[w] ??= capGeometry(w);
			const { geometry, topW, topD } = geoCache[w];
			const mat = new THREE.MeshPhysicalMaterial({
				color,
				roughness: color === COLORS.graphite ? 0.28 : 0.38,
				metalness: 0,
				clearcoat: 1,
				clearcoatRoughness: color === COLORS.graphite ? 0.12 : 0.22,
				sheen: 0.3,
				sheenColor: new THREE.Color(color).multiplyScalar(1.4),
				emissive: new THREE.Color(color === COLORS.graphite ? COLORS.marigold : '#000'),
				emissiveIntensity: 0
			});
			const cap = new THREE.Mesh(geometry, mat);
			cap.castShadow = cap.receiveShadow = true;

			const legend = new THREE.Mesh(
				new THREE.PlaneGeometry(topW, topD),
				new THREE.MeshPhysicalMaterial({
					map: legendTexture(label, topW, topD, legendColor, style),
					transparent: true,
					roughness: 0.5,
					clearcoat: 1,
					depthWrite: false
				})
			);
			legend.rotation.x = -Math.PI / 2;
			legend.position.y = CAP_H / 2 + 0.004;

			const holder = new THREE.Group();
			holder.add(cap, legend);
			const x = (col + w / 2) * U - (cols * U) / 2;
			const z = (row + 0.5) * U - (rows * U) / 2;
			const restY = CAP_H / 2 + 0.06;
			holder.position.set(x, restY, z);
			cap.userData.keyId = id;
			this.padGroup.add(holder);
			this.keys[id] = { holder, mat, restY, pos: 0, vel: 0, target: 0, travel: id === 'enter' ? 0.3 : 0.22 };
		}
		this.padGroup.rotation.y = -0.42;
	}

	#coin() {
		this.coinPivot = new THREE.Group();
		this.coinSpin = new THREE.Group();
		this.coinPivot.add(this.coinSpin);
		const side = new THREE.MeshPhysicalMaterial({ color: '#b99a62', metalness: 1, roughness: 0.32 });
		const mk = (s) => {
			const map = faceTexture(s);
			return new THREE.MeshPhysicalMaterial({
				map,
				bumpMap: map,
				bumpScale: 3,
				metalness: 0.55,
				roughness: 0.38,
				clearcoat: 0.6,
				clearcoatRoughness: 0.25
			});
		};
		const coin = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.26, 160, 1), [
			side,
			mk('work'),
			mk('life')
		]);
		coin.rotation.x = Math.PI / 2;
		coin.castShadow = true;
		coin.userData.coin = true;
		this.coinMesh = coin;
		this.coinSpin.add(coin);
		this.coinPivot.visible = false;
		this.scene.add(this.coinPivot);
		this.spin = { angle: 0, vel: 0, dragging: false, lastX: 0 };
		this.face = 'work';
	}

	#bindPointer() {
		const el = this.canvas;
		const aim = (e) => {
			const r = el.getBoundingClientRect();
			this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
		};
		el.addEventListener('pointermove', (e) => {
			aim(e);
			if (this.spin.dragging) {
				const dx = e.clientX - this.spin.lastX;
				this.spin.lastX = e.clientX;
				const d = dx * 0.012;
				this.spin.angle += d;
				this.spin.vel = d * 60;
				this.spin.moved += Math.abs(dx);
			}
			const hit = this.#hit();
			el.style.cursor = hit ? (this.phase === 'coin' ? 'grab' : 'pointer') : '';
		});
		el.addEventListener('pointerdown', (e) => {
			// touch has no hover, so aim at the tap itself before hit-testing
			aim(e);
			const hit = this.#hit();
			if (!hit) return;
			if (this.phase === 'coin' && hit.userData.coin) {
				this.spin.dragging = true;
				this.spin.lastX = e.clientX;
				this.spin.moved = 0;
				el.setPointerCapture(e.pointerId);
			} else if (hit.userData.keyId) {
				this.onKeyClick?.(hit.userData.keyId);
			}
		});
		const up = (e) => {
			// fingers leave no cursor behind: let the parallax settle back to centre
			if (e.pointerType !== 'mouse') this.pointer.set(0, 0);
			if (!this.spin.dragging) return;
			this.spin.dragging = false;
			if (this.spin.moved < 6) this.onFaceClick?.(this.face);
		};
		el.addEventListener('pointerup', up);
		el.addEventListener('pointercancel', up);
	}

	#hit() {
		this.raycaster.setFromCamera(this.pointer, this.camera);
		const targets = this.phase === 'coin' ? [this.coinMesh] : [...Object.values(this.keys).map((k) => k.holder.children[0]), this.padBase];
		return this.raycaster.intersectObjects(targets, false)[0]?.object;
	}

	resize() {
		const w = this.canvas.clientWidth,
			h = this.canvas.clientHeight;
		if (!w || !h) return;
		this.renderer.setSize(w, h, false);
		this.camera.aspect = w / h;
		this.portrait = w / h < 0.9;
		this.camera.updateProjectionMatrix();
		this.#placeCamera();
	}

	/** Portrait only: fraction of the screen height (from the top) taken by the terminal and hint. */
	setReservedTop(f) {
		this.reservedTop = Math.min(0.7, Math.max(0.2, f));
		if (this.portrait && this.phase !== 'coin') this.#placeCamera();
	}

	#padShift() {
		if (!this.portrait) return { x: -0.22, y: -0.02 };
		// centre the pad in the space left under the terminal
		const top = this.reservedTop ?? 0.5;
		return { x: 0, y: -((top + 1) / 2 - 0.5) };
	}

	#placeCamera() {
		// pad sits on the right on desktop, lower-middle on portrait
		let dist = 13.5;
		if (this.portrait) {
			const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
			const room = 1 - (this.reservedTop ?? 0.5);
			const fitW = 2.55 / (t * this.camera.aspect); // pad is ~4.4 wide on screen, plus margin
			const fitH = 1.9 / (t * room); // and ~3.2 tall
			dist = Math.max(fitW, fitH, 18);
		}
		this.camBase = new THREE.Vector3(0, dist * 0.8, dist * 0.6);
		this.camTarget = new THREE.Vector3(0, 0.2, 0);
		this.viewShift = this.phase === 'coin' ? { x: 0, y: 0.06 } : this.#padShift();
	}

	press(id, hold = false) {
		const k = this.keys[id];
		if (!k) return;
		k.target = 1;
		if (!hold) setTimeout(() => (k.target = 0), id === 'enter' ? 160 : 90);
	}
	release(id) {
		const k = this.keys[id];
		if (k) k.target = 0;
	}

	setEnterReady(on) {
		this.enterReady = on;
	}

	slam() {
		this.press('enter', true);
		this.shake = 1;
		this.enterReady = false;
		this.flash = 1;
		setTimeout(() => this.release('enter'), 260);
	}

	toCoin() {
		this.phase = 'coin';
		this.coinPivot.visible = true;
		const start = performance.now();
		this.tweens.push((now) => {
			const t = Math.min(1, (now - start) / 1600);
			const e = ease(t);
			this.padGroup.position.y = -e * 9;
			this.padGroup.rotation.x = e * 0.6;
			const from = this.#padShift();
			this.viewShift.x = from.x * (1 - e);
			this.viewShift.y = from.y * (1 - e) + 0.06 * e;
			this.coinPivot.position.set(0, 9 * (1 - e) + 1.2, 0);
			this.spin.angle = (1 - e) * Math.PI * 4;
			if (t >= 1) {
				this.padGroup.visible = false;
				return true;
			}
		});
	}

	turnTo(face) {
		const target = face === 'work' ? 0 : Math.PI;
		const n = Math.round((this.spin.angle - target) / (Math.PI * 2));
		this.spin.goal = target + n * Math.PI * 2;
	}

	#frame() {
		const dt = Math.min(this.clock.getDelta(), 1 / 30);
		const now = performance.now();
		const time = now / 1000;
		this.tweens = this.tweens.filter((f) => !f(now));

		// key springs
		for (const k of Object.values(this.keys)) {
			const stiff = 900,
				damp = 26;
			const a = stiff * (k.target - k.pos) - damp * k.vel;
			k.vel += a * dt;
			k.pos += k.vel * dt;
			k.holder.position.y = k.restY - k.pos * k.travel;
		}

		// enter invitation glow
		const enter = this.keys.enter;
		const pulse = this.enterReady ? 0.5 + 0.5 * Math.sin(time * 3.2) : 0;
		this.flash = Math.max(0, (this.flash || 0) - dt * 1.8);
		enter.mat.emissiveIntensity = this.flash * 0.35;
		const ep = new THREE.Vector3();
		enter.holder.getWorldPosition(ep);
		this.glow.position.set(ep.x, ep.y + 0.9, ep.z + 0.9);
		this.glow.intensity = pulse * 5 + this.flash * 30;

		// coin spin physics
		if (this.phase === 'coin' && !this.spin.dragging && this.tweens.length === 0) {
			if (this.spin.goal !== undefined) {
				this.spin.vel = (this.spin.goal - this.spin.angle) * 8;
				if (Math.abs(this.spin.goal - this.spin.angle) < 0.002) this.spin.goal = undefined;
			} else if (Math.abs(this.spin.vel) > 0.6) {
				this.spin.vel *= Math.pow(0.12, dt);
			} else {
				const snap = Math.round(this.spin.angle / Math.PI) * Math.PI;
				this.spin.vel += (snap - this.spin.angle) * 60 * dt - this.spin.vel * 9 * dt;
			}
			this.spin.angle += this.spin.vel * dt;
		}
		this.coinSpin.rotation.y = this.spin.angle;
		const face = Math.round(this.spin.angle / Math.PI) % 2 === 0 ? 'work' : 'life';
		if (face !== this.face) {
			this.face = face;
			this.onFaceChange?.(face);
		}

		// camera: parallax + shake
		this.look.lerp(this.pointer, 0.05);
		this.shake = Math.max(0, this.shake - dt * 2.8);
		const sh = this.shake * this.shake * 0.25;
		const cam = this.camera;
		cam.position
			.copy(this.camBase)
			.add(new THREE.Vector3(this.look.x * 1.2 + (Math.random() - 0.5) * sh, this.look.y * 0.8 + (Math.random() - 0.5) * sh, 0));
		cam.lookAt(this.camTarget);
		const w = this.canvas.clientWidth,
			h = this.canvas.clientHeight;
		cam.setViewOffset(w, h, this.viewShift.x * w, this.viewShift.y * h, w, h);

		if (this.coinPivot.visible) {
			this.coinPivot.lookAt(cam.position);
			this.coinPivot.rotateX(this.look.y * 0.12);
			this.coinPivot.rotateY(-this.look.x * 0.12);
			this.coinPivot.position.y += Math.sin(time * 1.4) * 0.002;
		}
		this.padGroup.position.y += 0;
		this.renderer.render(this.scene, cam);
	}

	dispose() {
		this.renderer.setAnimationLoop(null);
		this.ro.disconnect();
		this.renderer.dispose();
	}
}
