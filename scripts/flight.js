// Общее для сцен с ракетой: пламя под соплом, клубы дыма, летящие звёзды

import { clamp, random } from "./geometry.js";

export const NOZZLE = 134;         // сопло ниже центра ракеты
export const SEAT = -24;           // иллюминатор относительно центра ракеты
const HALF = 427;

let runtime;
let smoke = [];
let clock = 0;
let nextSmoke = 0;

export function setupFlight(rt) {
	runtime = rt;
	smoke = [];
	clock = nextSmoke = 0;
}

export function resize(inst, size) {
	inst.setSize(size, size);
}

// Ставит ракету вместе с пламенем
export function pose(ship, jet, x, y, angle = 0) {
	ship.setPosition(x, y);
	ship.angle = angle;
	jet.setPosition(x - Math.sin(angle) * NOZZLE, y + Math.cos(angle) * NOZZLE);
	jet.angle = angle;
}

export function scatterStars(stars, center) {
	for (const star of stars) {
		star.isVisible = true;
		star.setPosition(center + random(-HALF, HALF), random(0, 480));
		star.opacity = random(0.4, 1);
	}
}

export function streamStars(stars, center, dt) {
	for (const star of stars) {
		star.y += (260 + star.opacity * 380) * dt;
		if (star.y > 490)
			star.setPosition(center + random(-HALF, HALF), -12);
	}
}

// Клубы дыма расходятся по земле в обе стороны; pause: сколько секунд между ними
export function puff(x, y, pause, layer = "Boss") {
	if (clock < nextSmoke)
		return;
	nextSmoke = clock + pause;
	for (const side of [-1, 1]) {
		const inst = runtime.objects.Smoke.createInstance(layer, x + side * 10, y + random(-6, 6));
		inst.animationFrame = Math.floor(random(0, 3));
		inst.isVisible = true;
		smoke.push({ inst, vx: side * random(70, 210), vy: random(-45, 5), life: random(0.8, 1.5), size: random(50, 80) });
	}
}

export function updateSmoke(dt) {
	clock += dt;
	smoke = smoke.filter(s => {
		s.life -= dt;
		s.vx *= Math.exp(-1.2 * dt);
		s.size += 45 * dt;
		s.inst.setPosition(s.inst.x + s.vx * dt, s.inst.y + s.vy * dt);
		resize(s.inst, s.size);
		s.inst.opacity = clamp(s.life * 1.4);
		if (s.life > 0)
			return true;
		s.inst.destroy();
		return false;
	});
}
