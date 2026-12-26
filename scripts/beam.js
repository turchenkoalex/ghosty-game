// Зелёный луч из грибка. Мышь: стреляет в курсор. Пробел: туда, куда смотрит призрак.

import { face, isAlive } from "./ghost.js";
import { sound, vary } from "./audio.js";
import { burst } from "./sparks.js";
import { has, wornIn } from "./goods.js";

const FIRE_TIME = 0.4;
const COOLDOWN = 0.45;
const HIT_RADIUS = 42;
const QUICK_COOLDOWN = 0.36;      // с улучшениями из магазина
const WIDE = 1.35;
const MUZZLE = { x: 22, y: 6 };   // грибок относительно центра призрака
const LAYER = "Layer 0";

let beam, glow, length, targets;
let pause, radius;
let firing = 0;
let cooldown = 0;
let byMouse = false;
let shot = 0;              // номер выстрела: босс получает один удар за выстрел

// targets: evaporateAlong(a, b, radius, shot) испаряет духов, hitBoss(runtime, a, b, shot) ранит босса уровня
export function setupBeam(runtime, level) {
	targets = level;
	beam = runtime.objects.Beam.getFirstInstance();
	glow = runtime.objects.BeamGlow.getFirstInstance();
	length = beam.width;
	pause = has("quick") ? QUICK_COOLDOWN : COOLDOWN;
	radius = HIT_RADIUS * (has("wide") ? WIDE : 1);
	if (has("wide"))
		beam.height *= WIDE;
	for (const inst of [beam, glow]) inst.setAnimation(wornIn("beam") ?? "Default");
	beam.isVisible = glow.isVisible = false;
	firing = cooldown = 0;
}

// Чтобы щелчок, начавший игру, не стал выстрелом
export function delayBeam() {
	cooldown = 0.5;
}

export function hideBeam() {
	beam.isVisible = glow.isVisible = false;
}

export function updateBeam(runtime, ghost, dt) {
	cooldown -= dt;
	firing -= dt;

	if (firing <= 0 && cooldown <= 0 && isAlive()) {
		const mouse = runtime.mouse.isMouseButtonDown(0);
		if (mouse || runtime.keyboard.isKeyDown("Space")) {
			shot++;
			sound("beam", vary());
			byMouse = mouse;
			firing = FIRE_TIME;
			cooldown = FIRE_TIME + pause;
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
	for (const hit of targets.evaporateAlong({ x, y }, end, radius, shot))
		burst(runtime, hit.x, hit.y);
	targets.hitBoss(runtime, { x, y }, end, shot);
}
