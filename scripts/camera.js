// Камера: следует за призраком, на время боя с боссом встаёт над ареной

import { arenaCenter } from "./boss.js";

const BLEND = 3;       // скорость перехода между режимами

let locked = false;
let offset = 0;
let x = 0;

export function setupCamera(runtime) {
	locked = false;
	offset = 0;
	x = runtime.objects.Ghost.getFirstInstance().x;
}

export function updateCamera(runtime, ghost, dt) {
	const center = arenaCenter();
	const target = center ?? ghost.x;
	if (locked !== (center !== null)) {
		locked = center !== null;
		offset = x - target;
	}
	offset *= Math.exp(-BLEND * dt);
	x = target + offset;
	runtime.layout.scrollTo(x, runtime.layout.height / 2);
}
