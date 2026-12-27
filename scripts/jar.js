// Начало лаборатории: призрак очнулся в банке, бьётся о стекло, оно трескается и разлетается.
// После гибели сцена не повторяется. Enter или пробел пропускает её

import { face, freeze, release, isAfterDeath } from "./ghost.js";
import { delayBeam } from "./beam.js";
import { holdPet } from "./outfit.js";
import { sound } from "./audio.js";
import { sayAt, hush } from "./speech.js";
import { createMenuInput } from "./menuinput.js";
import { clamp, random, pick } from "./geometry.js";

const LAYER = "Layer 0";
const INSIDE_Y = 312;              // где призрак висит в банке
const FREE = { x: 400, y: 285 };   // отсюда начинается игра
const PET_SPOT = { x: 165, y: 300 };         // друг ждёт снаружи
const BUBBLE_Y = 118;
const HINT = "Enter — пропустить";
const FLUID_OPACITY = 0.38;
const LUNGE = 16;                  // до стенки банки, px
const HIT_AT = 0.55;               // доля шага, когда призрак ударяется о стекло
const SHAKE_FADE = 7;
const FLOOR_Y = 420;
const GRAVITY = 900;
const SHARDS = { glass: 34, drops: 26, life: 3.2 };

// Сцена по шагам: [имя, секунд]
const STEPS = [["wake", 1.6], ["plea", 2.4], ["bump", 0.8], ["bump", 0.7], ["bump", 0.7], ["burst", 1], ["free", 1.9]];
const SKIP_KEYS = { skip: ["Enter", "Space"] };

let runtime, glass, fluid, broken, home, size, readKeys;
let shards = [];
let step = 0;
let time = 0;
let clock = 0;
let shake = 0;
let active = false;
let from = null;                   // откуда призрак вылетает
let isHit = false;

export function startJar(rt) {
	runtime = rt;
	const ghost = runtime.objects.Ghost.getFirstInstance();
	const jar = runtime.objects.Jar.getAllInstances();
	glass = jar.find(q => q.hasTags("glass"));
	fluid = jar.find(q => q.hasTags("fluid"));
	broken = runtime.objects.LabProp.getAllInstances().find(q => q.hasTags("jar"));
	shards = [];
	active = !isAfterDeath();
	glass.isVisible = fluid.isVisible = active;
	broken.isVisible = !active;
	if (!active)
		return;

	home = { x: glass.x, y: glass.y };
	size = Math.abs(ghost.width);
	fluid.opacity = FLUID_OPACITY;
	step = time = clock = shake = 0;
	isHit = false;
	readKeys = createMenuInput(SKIP_KEYS);
	freeze(ghost);
	ghost.setPosition(home.x, INSIDE_Y);
	holdPet(PET_SPOT);
}

// Возвращает true, пока идёт сцена
export function updateJar(ghost, dt) {
	updateShards(dt);
	if (!active)
		return false;
	if (readKeys(runtime).skip) {
		finish(ghost);
		return false;
	}

	time += dt;
	clock += dt;
	if (time >= STEPS[step][1]) {
		step++;
		time = 0;
		isHit = false;
		if (step >= STEPS.length) {
			finish(ghost);
			return false;
		}
	}
	play(ghost, STEPS[step][0], time / STEPS[step][1]);

	shake *= Math.exp(-SHAKE_FADE * dt);
	for (const inst of [glass, fluid]) inst.x = home.x + Math.sin(clock * 60) * shake;
	return true;
}

function play(ghost, name, k) {
	const float = INSIDE_Y + Math.sin(clock * 2.5) * 5;
	switch (name) {
	case "wake":
		// Оглядывается по сторонам
		face(ghost, k > 0.35 && k < 0.7 ? -1 : 1);
		ghost.setPosition(home.x, float);
		break;

	case "plea":
		ghost.setPosition(home.x, float);
		sayAt(ghost, "Где это я? Эй, выпустите меня!", home.x, BUBBLE_Y, HINT);
		break;

	case "bump": {
		hush();
		// Отплывает назад, бросается на стекло и отскакивает
		const x = k < HIT_AT ? -10 * Math.sin(k / HIT_AT * Math.PI) + LUNGE * (k / HIT_AT) ** 4 : LUNGE * (1 - (k - HIT_AT) / (1 - HIT_AT));
		ghost.setPosition(home.x + x, float);
		if (k >= HIT_AT && !isHit)
			hit(ghost);
		break;
	}

	case "burst": {
		const ease = 1 - (1 - k) ** 3;
		ghost.setPosition(from.x + (FREE.x - from.x) * ease, from.y + (FREE.y - from.y) * ease - Math.sin(k * Math.PI) * 40);
		ghost.angle = ease * Math.PI * 2;
		resize(ghost, 1 + Math.sin(k * Math.PI) * 0.2);
		break;
	}

	case "free":
		ghost.angle = 0;
		resize(ghost, 1);
		ghost.setPosition(FREE.x, FREE.y + Math.sin(time * 5) * 4);
		if (time > 0.2)
			sayAt(ghost, "Свобода! Скорее отсюда!", FREE.x, BUBBLE_Y);
		break;
	}
}

function resize(ghost, k) {
	ghost.setSize(size * k * Math.sign(ghost.width), size * k);
}

function hit(ghost) {
	isHit = true;
	shake = 5;
	const isLast = STEPS[step + 1][0] !== "bump";
	if (!isLast) {
		glass.animationFrame++;
		sound("clank", 0.8 + glass.animationFrame * 0.2);
		throwShards("Glass", 4, ghost.x + 40);
		return;
	}
	shatter();
	from = { x: ghost.x, y: ghost.y };
	step++;
	time = 0;
}

function shatter() {
	glass.isVisible = fluid.isVisible = false;
	broken.isVisible = true;
	sound("glass");
	throwShards("Glass", SHARDS.glass);
	throwShards("Drop", SHARDS.drops);
}

function finish(ghost) {
	if (glass.isVisible)
		shatter();
	active = false;
	hush();
	ghost.angle = 0;
	resize(ghost, 1);
	face(ghost, 1);
	ghost.setPosition(FREE.x, FREE.y);
	release(ghost);
	holdPet(null);
	delayBeam();                   // пробел, пропустивший сцену, не должен стать выстрелом
}

// Осколки и капли: летят от банки, подпрыгивают на полу и тают. x: место удара, без него по всей банке
function throwShards(kind, count, x = null) {
	for (let i = 0; i < count; i++) {
		const dx = random(-50, 50);
		const inst = runtime.objects.Shard.createInstance(LAYER, x ?? home.x + dx, random(INSIDE_Y - 60, INSIDE_Y + 50));
		inst.setAnimation(kind);
		inst.animationFrame = pick([0, 1, 2]);
		inst.isVisible = true;
		inst.angle = random(0, Math.PI * 2);
		const push = x === null ? dx * 4 + random(-60, 140) : random(40, 160);
		shards.push({ inst, vx: push, vy: random(-320, 40), spin: random(-9, 9), life: SHARDS.life * random(0.5, 1), isDrop: kind === "Drop" });
	}
}

function updateShards(dt) {
	shards = shards.filter(s => {
		s.life -= dt;
		s.vy += GRAVITY * dt;
		s.inst.setPosition(s.inst.x + s.vx * dt, Math.min(FLOOR_Y, s.inst.y + s.vy * dt));
		s.inst.angle += s.spin * dt;
		if (s.inst.y >= FLOOR_Y) {
			if (s.isDrop)
				s.life = 0;
			s.vy *= -0.3;
			s.vx *= 0.5;
			s.spin *= 0.4;
		}
		s.inst.opacity = clamp(s.life * 2);
		if (s.life > 0)
			return true;
		s.inst.destroy();
		return false;
	});
}
