// Искры от попаданий луча, того же цвета, что и он

import { wornIn } from "./goods.js";

let sparks = [];

export function setupSparks() {
	sparks = [];
}

export function burst(runtime, x, y, count = 12) {
	for (let i = 0; i < count; i++) {
		const inst = runtime.objects.Spark.createInstance("Layer 0", x, y);
		const a = Math.random() * Math.PI * 2;
		const v = 60 + Math.random() * 150;
		inst.setAnimation(wornIn("beam") ?? "Default");
		inst.isVisible = true;
		sparks.push({ inst, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.5 + Math.random() * 0.4 });
	}
}

export function updateSparks(dt) {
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
