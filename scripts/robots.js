// Роботы лаборатории ловят призрака. Луч ломает их: робот падает, искрит и гаснет.
// Drone: висит, заметив призрака, гонится и хватает клешнёй, потом возвращается.
//        С тегами flier и walker — часовой: стережёт верх или низ и встаёт на пути призрака
// Catcher: ездит по полу и стреляет сетями
// Claw: хватка на потолке, наводится на пролетающего внизу и падает на тросе
// Zapper: шар летает вверх и вниз поперёк пути и то включает, то выключает разряды

import { face } from "./ghost.js";
import { sound, vary } from "./audio.js";
import { fireNet } from "./nets.js";
import { burst } from "./sparks.js";
import { random, clamp, distance, distanceToSegment } from "./geometry.js";

const HEALTH = { Drone: 1, Catcher: 2, Claw: 1, Zapper: 1 };
const TOUCH = { Drone: 50, Catcher: 56, Claw: 48, Zapper: 42 };
const NOTICE = 440;
const DRONE = { speed: 150, turn: 2.6, chase: [5, 7], rest: [1, 2], leash: 640, home: 160, reach: 24 };
const GUARD = { radius: 430, speed: 120, flier: [48, 260], walker: [220, 425] };   // высоты для центра призрака
const CATCHER = { speed: 85, keep: 200, range: 260, windup: 0.5, gap: [2.2, 3.2], muzzle: { x: 42, y: -4 } };
const CLAW = { aim: 170, windup: 0.45, follow: 150, drop: 560, low: 370, lift: 150, rest: 0.9, hook: 34 };
const ZAPPER = { zone: [80, 380], speed: 95, on: 1.3, off: 1.2, radius: 66 };
const FALL = 900;
const FLOOR_Y = 390;
const WRECK_TIME = 1.2;
const LAYER = "Robots";

let robots = [];

function add(inst, cable = null) {
	const kind = inst.animationName;
	robots.push({
		inst, kind, cable, zone: inst.hasTags("flier") ? GUARD.flier : inst.hasTags("walker") ? GUARD.walker : null, home: { x: inst.x, y: inst.y }, state: "idle", timer: random(0.3, 1), health: HEALTH[kind],
		vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, isOn: false, phase: random(0, 6), flash: 0, lastShot: -1
	});
}

export function setupRobots(runtime) {
	robots = [];
	const cables = runtime.objects.Cable.getAllInstances();
	for (const inst of runtime.objects.Robot.getAllInstances())
		add(inst, inst.animationName === "Claw" ? cables.find(c => Math.abs(c.x - inst.x) < 2) : null);
}

// Охотник зовёт дронов
export function callDrone(runtime, x, y) {
	const inst = runtime.objects.Robot.createInstance(LAYER, x, y);
	inst.setAnimation("Drone");
	add(inst);
	const robot = robots[robots.length - 1];
	robot.kind = "Drone";
	robot.health = HEALTH.Drone;
}

export function updateRobots(runtime, ghost, dt) {
	for (const r of robots) {
		r.phase += dt;
		r.flash -= dt;
		if (r.state === "wreck")
			fall(runtime, r, dt);
		else if (!r.isRetired)
			MOVES[r.kind](runtime, r, ghost, dt);
		if (r.state !== "wreck")
			r.inst.colorRgb = r.flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
		if (r.cable)
			r.cable.height = Math.max(1, r.inst.y - 54);
	}
	robots = robots.filter(r => !r.isGone);
}

// Все роботы отключаются: позади точки сохранения и после победы
export function retreatAll() {
	for (const r of robots) {
		r.isRetired = true;
		act(r, false);
	}
}

const isHarmless = r => r.state === "wreck" || r.isRetired;

export function findAttacker(ghost) {
	const r = robots.find(r => {
		if (isHarmless(r))
			return false;
		// Клешня дрона и крюк хватки ниже корпуса
		const y = r.inst.y + (r.kind === "Drone" ? DRONE.reach : r.kind === "Claw" ? CLAW.hook : 0);
		return Math.hypot(r.inst.x - ghost.x, y - ghost.y) < (r.isOn ? ZAPPER.radius : TOUCH[r.kind]);
	});
	return r && {
		inst: r.inst,
		retreat() {
			if (r.kind === "Drone")
				enter(r, "home");
			if (r.kind === "Claw")
				enter(r, "lift", CLAW.rest);
		}
	};
}

// Луч: один удар за выстрел. Возвращает места попаданий для искр
export function breakAlong(a, b, radius, shot) {
	const hits = robots.filter(r => !isHarmless(r) && r.lastShot !== shot && distanceToSegment(r.inst, a, b) < radius);
	for (const r of hits) {
		r.lastShot = shot;
		r.flash = 0.18;
		r.health--;
		sound(r.health > 0 ? "clank" : "crash", vary());
		if (r.health > 0)
			continue;
		act(r, false);
		enter(r, "wreck", WRECK_TIME);
		r.vy = -120;
		r.inst.colorRgb = [0.5, 0.45, 0.5];
		if (r.cable) {
			r.cable.isVisible = false;
			r.cable = null;
		}
	}
	return hits.map(r => ({ x: r.inst.x, y: r.inst.y }));
}

function enter(r, state, timer = 0) {
	r.state = state;
	r.timer = timer;
}

// Атакующая анимация: красный глаз, раскрытая клешня, разряды
function act(r, isActive) {
	if (r.isActing === isActive)
		return;
	r.isActing = isActive;
	r.isOn = isActive && r.kind === "Zapper";
	r.inst.setAnimation(r.kind + (isActive ? "Act" : ""));
}

function fall(runtime, r, dt) {
	const { inst } = r;
	if (inst.y < FLOOR_Y) {
		r.vy += FALL * dt;
		inst.y = Math.min(FLOOR_Y, inst.y + r.vy * dt);
		inst.angle += 2.5 * r.dir * dt;
		return;
	}
	r.timer -= dt;
	inst.opacity = Math.min(1, r.timer * 2);
	if (Math.random() < dt * 5)
		burst(runtime, inst.x + random(-20, 20), inst.y - 10, 2);
	if (r.timer <= 0) {
		inst.destroy();
		r.isGone = true;
	}
}

function moveTo(inst, x, y, step) {
	const d = Math.hypot(x - inst.x, y - inst.y);
	const k = d <= step ? 1 : step / d;
	inst.setPosition(inst.x + (x - inst.x) * k, inst.y + (y - inst.y) * k);
	return k === 1;
}

const MOVES = {
	Drone(runtime, r, ghost, dt) {
		const { inst, home } = r;
		r.timer -= dt;
		if (r.zone && r.state !== "home") {
			const isGuarding = Math.abs(ghost.x - inst.x) < GUARD.radius;
			const y = isGuarding ? clamp(ghost.y, ...r.zone) - DRONE.reach : home.y + Math.sin(r.phase * 1.3) * 30;
			moveTo(inst, home.x + Math.sin(r.phase * 0.8) * 70, y, GUARD.speed * dt);
			face(inst, ghost.x - inst.x);
			act(r, isGuarding);
		} else if (r.state === "idle") {
			act(r, false);
			inst.setPosition(home.x + Math.sin(r.phase) * 40, home.y + Math.sin(r.phase * 1.7) * 14);
			face(inst, ghost.x - inst.x);
			if (r.timer <= 0 && distance(inst, ghost) < NOTICE) {
				enter(r, "chase", random(...DRONE.chase));
				r.vx = r.vy = 0;
				act(r, true);
				sound("zap", vary(1.5));
			}
		} else if (r.state === "chase") {
			const dx = ghost.x - inst.x, dy = ghost.y - DRONE.reach - inst.y;
			const d = Math.hypot(dx, dy) || 1;
			const k = Math.min(1, DRONE.turn * dt);
			r.vx += (dx / d * DRONE.speed - r.vx) * k;
			r.vy += (dy / d * DRONE.speed - r.vy) * k;
			inst.setPosition(inst.x + r.vx * dt, inst.y + r.vy * dt);
			face(inst, dx);
			if (r.timer <= 0 || distance(inst, home) > DRONE.leash)
				enter(r, "home");
		} else {
			act(r, false);
			if (moveTo(inst, home.x, home.y, DRONE.home * dt)) {
				r.phase = 0;
				enter(r, "idle", random(...DRONE.rest));
			}
		}
	},

	Catcher(runtime, r, ghost, dt) {
		const { inst, home } = r;
		const dx = ghost.x - inst.x;
		if (Math.abs(dx) > NOTICE) {
			act(r, false);
			r.state = "idle";
			return;
		}
		face(inst, dx);
		r.timer -= dt;
		if (r.state === "windup") {
			if (r.timer > 0)
				return;
			const m = CATCHER.muzzle;
			fireNet(runtime, { x: inst.x + m.x * Math.sign(dx || 1), y: inst.y + m.y }, ghost);
			act(r, false);
			enter(r, "idle", random(...CATCHER.gap));
			return;
		}
		if (Math.abs(dx) > CATCHER.keep)
			inst.x = clamp(inst.x + Math.sign(dx) * CATCHER.speed * dt, home.x - CATCHER.range, home.x + CATCHER.range);
		if (r.timer <= 0) {
			act(r, true);
			enter(r, "windup", CATCHER.windup);
		}
	},

	Claw(runtime, r, ghost, dt) {
		const { inst, home } = r;
		r.timer -= dt;
		if (r.state === "idle") {
			// Едет по потолку за призраком, но недалеко от своего места
			inst.x = clamp(inst.x + clamp(ghost.x - inst.x, -CLAW.follow * dt, CLAW.follow * dt), home.x - 160, home.x + 160);
			if (r.timer <= 0 && Math.abs(ghost.x - inst.x) < CLAW.aim) {
				enter(r, "aim", CLAW.windup);
				act(r, true);
				sound("zap", vary(1.2));
			}
		} else if (r.state === "aim") {
			inst.x += clamp(ghost.x - inst.x, -CLAW.follow * 1.4 * dt, CLAW.follow * 1.4 * dt);
			if (r.timer <= 0) {
				enter(r, "drop");
				sound("charge", 1.6);
			}
		} else if (r.state === "drop") {
			inst.y += CLAW.drop * dt;
			if (inst.y >= CLAW.low) {
				inst.y = CLAW.low;
				enter(r, "lift", CLAW.rest);
				sound("clank", 0.6);
			}
		} else if (r.timer <= 0) {
			act(r, false);
			inst.y = Math.max(home.y, inst.y - CLAW.lift * dt);
			if (inst.y === home.y)
				enter(r, "idle", 0.8);
		}
		if (r.cable)
			r.cable.x = inst.x;
	},

	Zapper(runtime, r, ghost, dt) {
		const { inst } = r;
		inst.y += r.dir * ZAPPER.speed * dt;
		if (inst.y < ZAPPER.zone[0] || inst.y > ZAPPER.zone[1]) {
			inst.y = clamp(inst.y, ...ZAPPER.zone);
			r.dir = -r.dir;
		}
		r.timer -= dt;
		if (r.timer <= 0) {
			act(r, !r.isActing);
			r.timer = r.isActing ? ZAPPER.on : ZAPPER.off;
			if (r.isActing && Math.abs(ghost.x - inst.x) < NOTICE)
				sound("zap", vary());
		}
	}
};
