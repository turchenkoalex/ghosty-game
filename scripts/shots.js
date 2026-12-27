// Летящие снаряды машин и инопланетян: искры, пар, плазма. Сбиваются лучом

import { hurtGhost } from "./ghost.js";
import { burst } from "./sparks.js";
import { clamp, distance, distanceToSegment } from "./geometry.js";

const KINDS = {
	Spark: { speed: 250, life: 3, radius: 32 },
	Puff: { speed: 135, life: 2.2, radius: 38 },
	Plasma: { speed: 265, life: 3.2, radius: 32 },
	Drop: { speed: 190, life: 2.1, radius: 32, animation: "Plasma" }          // плазма, падающая с тарелки
};
const BEAM_RADIUS = 32;
const LAYER = "Layer 0";

let shots = [];

export function setupShots() {
	shots = [];
}

export function fire(runtime, kind, x, y, angle) {
	const inst = runtime.objects.Shot.createInstance(LAYER, x, y);
	const { speed, life, animation = kind } = KINDS[kind];
	inst.setAnimation(animation);
	inst.isVisible = true;
	shots.push({ inst, kind, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life });
}

// Выстрел в призрака; turn отклоняет от прямой, радианы
export function fireAt(runtime, kind, from, ghost, turn = 0) {
	fire(runtime, kind, from.x, from.y, Math.atan2(ghost.y - from.y, ghost.x - from.x) + turn);
}

export function updateShots(ghost, dt) {
	shots = shots.filter(s => {
		const { inst } = s;
		s.life -= dt;
		inst.setPosition(inst.x + s.vx * dt, inst.y + s.vy * dt);
		inst.opacity = clamp(s.life * 3);
		if (s.life > 0 && !(distance(inst, ghost) < KINDS[s.kind].radius && hurtGhost(ghost, inst)))
			return true;
		inst.destroy();
		return false;
	});
}

// Сбивает снаряды вдоль луча a-b, возвращает места попаданий для искр
export function shootShots(a, b) {
	const spots = [];
	shots = shots.filter(s => {
		if (distanceToSegment(s.inst, a, b) > BEAM_RADIUS)
			return true;
		spots.push({ x: s.inst.x, y: s.inst.y });
		s.inst.destroy();
		return false;
	});
	return spots;
}

export function clearShots(runtime) {
	for (const s of shots) {
		burst(runtime, s.inst.x, s.inst.y, 4);
		s.inst.destroy();
	}
	shots = [];
}
