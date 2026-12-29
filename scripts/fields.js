// Силовые поля перегораживают путь. Поле гаснет, если сломать лучом его генератор: он стоит чуть раньше.
// Сломанные генераторы остаются сломанными и после гибели

import { isAfterDeath, isAlive } from "./ghost.js";
import { sound, vary } from "./audio.js";
import { burst } from "./sparks.js";
import { say, hush } from "./speech.js";
import { distanceToSegment } from "./geometry.js";

const HITS = 3;
const STOP = 58;                   // ближе к полю не подлететь
const TALK = 150;
const FADE = 0.7;
const CORE_Y = -86;                // шар генератора относительно его основания
const HINT = "Силовое поле! Надо сломать генератор: он светится рядом.";

let runtime;
let fields = [];
let broken = new Set();            // переживает перезапуск уровня
let isHinting = false;

export const getBroken = () => [...broken];
export const restoreBroken = ids => { broken = new Set(ids); };

export function setupFields(rt) {
	runtime = rt;
	if (!isAfterDeath())
		broken = new Set();
	const generators = runtime.objects.Generator.getAllInstances().sort((a, b) => a.x - b.x);
	fields = runtime.objects.Barrier.getAllInstances().sort((a, b) => a.x - b.x).map((wall, id) => {
		const isOff = broken.has(id);
		wall.isVisible = !isOff;
		if (isOff)
			generators[id].setAnimation("Off");
		return { id, wall, width: wall.width, generator: generators[id], hits: isOff ? 0 : HITS, fade: isOff ? 0 : 1, flash: 0, lastShot: -1 };
	});
	isHinting = false;
}

// Луч: один удар за выстрел. Возвращает места попаданий для искр
export function breakGenerators(a, b, radius, shot) {
	const spots = [];
	for (const f of fields) {
		const core = { x: f.generator.x, y: f.generator.y + CORE_Y };
		if (f.hits === 0 || f.lastShot === shot || distanceToSegment(core, a, b) > radius)
			continue;
		f.lastShot = shot;
		f.flash = 0.18;
		f.hits--;
		spots.push(core);
		sound("clank", vary(1.4));
		if (f.hits > 0)
			continue;
		broken.add(f.id);
		f.generator.setAnimation("Off");
		burst(runtime, core.x, core.y, 24);
		sound("field");
	}
	return spots;
}

export function updateFields(ghost, dt) {
	let near = null;
	for (const f of fields) {
		f.flash -= dt;
		f.generator.colorRgb = f.flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
		if (f.hits === 0) {
			// Гаснет, сужаясь
			f.fade = Math.max(0, f.fade - dt / FADE);
			f.wall.isVisible = f.fade > 0;
			f.wall.width = f.width * Math.max(0.05, f.fade);
			f.wall.opacity = f.fade * (0.6 + Math.random() * 0.4);
			continue;
		}
		const gap = f.wall.x - ghost.x;
		if (gap < STOP)
			ghost.x = f.wall.x - STOP;
		if (gap < TALK)
			near = f;
	}
	if (near && isAlive()) {
		say(runtime, ghost, HINT, ghost);
		isHinting = true;
	} else if (isHinting) {
		hush();
		isHinting = false;
	}
}
