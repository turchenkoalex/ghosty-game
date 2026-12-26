// Зелёный луч из грибка. Мышь: стреляет в курсор. Пробел: туда, куда смотрит призрак.

import { face, isAlive } from "./ghost.js";
import { evaporateAlong } from "./spirits.js";

const FIRE_TIME = 0.4;
const COOLDOWN = 0.45;
const HIT_RADIUS = 42;
const MUZZLE = { x: 22, y: 6 };   // грибок относительно центра призрака
const LAYER = "Layer 0";

let beam, glow, length;
let firing = 0;
let cooldown = 0;
let byMouse = false;
let sparks = [];

export function setupBeam(runtime) {
	beam = runtime.objects.Beam.getFirstInstance();
	glow = runtime.objects.BeamGlow.getFirstInstance();
	length = beam.width;
	beam.isVisible = glow.isVisible = false;
	firing = cooldown = 0;
	sparks = [];
}

export function hideBeam() {
	beam.isVisible = glow.isVisible = false;
	for (const s of sparks) s.inst.destroy();
	sparks = [];
}

export function updateBeam(runtime, ghost, dt) {
	updateSparks(dt);
	cooldown -= dt;
	firing -= dt;

	if (firing <= 0 && cooldown <= 0 && isAlive()) {
		const mouse = runtime.mouse.isMouseButtonDown(0);
		if (mouse || runtime.keyboard.isKeyDown("Space")) {
			byMouse = mouse;
			firing = FIRE_TIME;
			cooldown = FIRE_TIME + COOLDOWN;
		}
	}

	const active = firing > 0 && isAlive();
	beam.isVisible = glow.isVisible = active;
	if (!active)
		return;

	if (byMouse)
		face(ghost, runtime.mouse.getMouseX(LAYER) - ghost.x);

	const side = Math.sign(ghost.width);
	const x = ghost.x + MUZZLE.x * side;
	const y = ghost.y + MUZZLE.y;
	let angle = side > 0 ? 0 : Math.PI;
	if (byMouse)
		angle = Math.atan2(runtime.mouse.getMouseY(LAYER) - y, runtime.mouse.getMouseX(LAYER) - x);

	// Быстро вылетает и сужается к концу выстрела
	const reach = length * Math.min(1, (FIRE_TIME - firing + dt) / 0.08);
	beam.setPosition(x, y);
	beam.angle = angle;
	beam.width = reach;
	beam.opacity = Math.min(1, firing / 0.12);
	glow.setPosition(x, y);
	glow.opacity = beam.opacity;

	const end = { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach };
	for (const hit of evaporateAlong({ x, y }, end, HIT_RADIUS))
		burst(runtime, hit.x, hit.y);
}

function burst(runtime, x, y) {
	for (let i = 0; i < 12; i++) {
		const inst = runtime.objects.Spark.createInstance(LAYER, x, y);
		const a = Math.random() * Math.PI * 2;
		const v = 60 + Math.random() * 150;
		inst.isVisible = true;
		sparks.push({ inst, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.5 + Math.random() * 0.4 });
	}
}

function updateSparks(dt) {
	sparks = sparks.filter(s => {
		s.life -= dt;
		if (s.life <= 0) {
			s.inst.destroy();
			return false;
		}
		s.inst.setPosition(s.inst.x + s.vx * dt, s.inst.y + s.vy * dt);
		s.inst.opacity = Math.min(1, s.life * 3);
		return true;
	});
}
