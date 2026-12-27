// Лечебный грибок посреди боя с боссом: падает, откатывается в сторону и ждёт, пока призраку понадобится лечение

import { heal, isAlive, isHealthy } from "./ghost.js";
import { clamp } from "./geometry.js";

const FLOOR = 345;
const SPEED = 190;
const RADIUS = 62;

let snacks = [];
let clock = 0;

export function setupSnacks() {
	snacks = [];
}

// to: куда откатится по горизонтали
export function dropSnack(runtime, x, y, to) {
	const inst = runtime.objects.Snack.createInstance("Boss", x, y);
	inst.isVisible = true;
	snacks.push({ inst, to });
}

export function clearSnacks() {
	for (const { inst } of snacks) inst.destroy();
	snacks = [];
}

export function updateSnacks(ghost, dt) {
	clock += dt;
	snacks = snacks.filter(({ inst, to }) => {
		inst.x += clamp(to - inst.x, -SPEED * dt, SPEED * dt);
		inst.y = Math.min(FLOOR, inst.y + SPEED * dt);
		inst.angle = Math.sin(clock * 5) * 0.15;
		if (!isAlive() || isHealthy() || Math.hypot(ghost.x - inst.x, ghost.y - inst.y) > RADIUS)
			return true;
		heal();
		inst.destroy();
		return false;
	});
}
