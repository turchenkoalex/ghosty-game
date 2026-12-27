// Инопланетяне Луны. Подбитые лучом кувыркаются и уплывают вверх: притяжение здесь слабое.
// Hopper: прыгает на призрака высоко и медленно
// Blaster: держится поодаль и стреляет плазмой по два раза
// Saucer: тарелка пролетает над призраком и роняет плазму. С тегами flier и walker — часовой, встаёт на пути
// Jelly: медуза плывёт к призраку и бьёт разрядом вокруг себя
// Worm: червь сидит в норе и выскакивает, когда призрак пролетает над ней

import { face, hurtGhost } from "./ghost.js";
import { sound, vary } from "./audio.js";
import { fire, fireAt, shootShots } from "./shots.js";
import { burst } from "./sparks.js";
import { random, clamp, distance, distanceToSegment, moveTo } from "./geometry.js";

const HEALTH = { Hopper: 1, Blaster: 2, Saucer: 1, Jelly: 1, Worm: 1 };
const TOUCH = { Hopper: 50, Blaster: 46, Saucer: 48, Jelly: 48, Worm: 44 };
const NOTICE = 440;
const HOPPER = { leash: 460, start: 340, windup: 0.5, jump: 1.4, reach: 330, height: [70, 280], rest: [0.9, 1.6], stroll: 70 };
const BLASTER = { speed: 75, keep: 270, range: 260, windup: 0.6, burst: 0.28, shots: 2, gap: [1.8, 2.7], gun: { x: 60, y: 24 } };
const SAUCER = { speed: 150, leash: 480, y: [70, 150], above: 150, drop: 46, gap: [1.3, 1.9], hatch: 34 };
const GUARD = { radius: 430, speed: 118, flier: [48, 260], walker: [220, 425] };
const JELLY = { speed: 80, leash: 380, charge: 0.7, start: 165, radius: 135, time: 0.35, gap: [1.4, 2.2] };
const WORM = { near: 120, warn: 0.75, up: 900, stay: 0.7, down: 420, gap: 1.5, hidden: 690, raised: [405, 560], head: 228 };
const FLOAT_TIME = 1.5;

let aliens = [];
let pulses = [];

export function setupAliens(runtime) {
	pulses = [];
	aliens = [...runtime.objects.Alien.getAllInstances(), ...runtime.objects.Worm.getAllInstances()].map(inst => ({
		inst, kind: inst.animationName, zone: inst.hasTags("flier") ? GUARD.flier : inst.hasTags("walker") ? GUARD.walker : null,
		home: { x: inst.x, y: inst.y }, state: "idle", timer: random(0.3, 1), health: HEALTH[inst.animationName],
		dir: Math.random() < 0.5 ? -1 : 1, phase: random(0, 6), flash: 0, lastShot: -1
	}));
}

export function updateAliens(runtime, ghost, dt) {
	for (const a of aliens) {
		a.phase += dt;
		a.flash -= dt;
		a.timer -= dt;
		if (a.state === "gone")
			floatAway(a, dt);
		else if (!a.isRetired)
			MOVES[a.kind](runtime, a, ghost, dt);
		a.inst.colorRgb = a.flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
	}
	aliens = aliens.filter(a => !a.isGone);
	updatePulses(ghost, dt);
}

// Больше не нападают: позади точки сохранения и после победы
export function retreatAliens() {
	for (const a of aliens) {
		a.isRetired = true;
		act(a, false);
		if (a.kind === "Worm")
			a.inst.y = WORM.hidden;
	}
}

const isHarmless = a => a.state === "gone" || a.isRetired;
const headOf = a => a.kind === "Worm" ? { x: a.inst.x, y: a.inst.y - WORM.head } : a.inst;

export function findAttacker(ghost) {
	return aliens.find(a => {
		if (isHarmless(a))
			return false;
		// У червя опасно всё тело от головы до норы
		if (a.kind === "Worm")
			return a.inst.y < WORM.hidden - 60 && distanceToSegment(ghost, headOf(a), { x: a.inst.x, y: 420 }) < TOUCH.Worm;
		return distance(a.inst, ghost) < TOUCH[a.kind];
	})?.inst;
}

// Луч: один удар за выстрел, заодно сбивает плазму. Возвращает места попаданий для искр
export function zapAliens(from, to, radius, shot) {
	const spots = shootShots(from, to);
	for (const a of aliens) {
		const head = headOf(a);
		if (isHarmless(a) || a.lastShot === shot || distanceToSegment(head, from, to) > radius || a.kind === "Worm" && a.inst.y > WORM.raised[1])
			continue;
		a.lastShot = shot;
		a.flash = 0.18;
		a.health--;
		spots.push({ x: head.x, y: head.y });
		sound(a.health > 0 ? "bosshit" : "poof", vary(1.3));
		if (a.health > 0)
			continue;
		act(a, false);
		enter(a, "gone", FLOAT_TIME);
	}
	return spots;
}

function enter(a, state, timer = 0) {
	a.state = state;
	a.timer = timer;
}

// Атакующая анимация: злые глаза
function act(a, isActive) {
	if (a.isActing === isActive)
		return;
	a.isActing = isActive;
	a.inst.setAnimation(a.kind + (isActive ? "Act" : ""));
}

function floatAway(a, dt) {
	const { inst } = a;
	if (a.kind === "Worm") {
		inst.y += WORM.down * dt;           // червь прячется насовсем
	} else {
		inst.y -= 90 * dt;
		inst.angle += 3.2 * a.dir * dt;
	}
	inst.opacity = clamp(a.timer / FLOAT_TIME * 1.5);
	if (a.timer <= 0) {
		inst.destroy();
		a.isGone = true;
	}
}

const isNear = (a, ghost) => Math.abs(ghost.x - a.inst.x) < NOTICE;

const MOVES = {
	Hopper(runtime, a, ghost) {
		const { inst, home } = a;
		const dx = ghost.x - inst.x;
		if (a.state === "jump") {
			const k = clamp(1 - a.timer / HOPPER.jump);
			inst.setPosition(a.from + (a.to - a.from) * k, home.y - a.height * 4 * k * (1 - k));
			if (a.timer <= 0) {
				inst.y = home.y;
				act(a, false);
				enter(a, "idle", random(...HOPPER.rest));
			}
			return;
		}
		if (a.state === "windup") {
			if (a.timer > 0)
				return;
			// Вершина прыжка приходится на призрака, а мирный прыжок короткий
			const goal = a.isHunting ? inst.x + clamp(dx * 2, -HOPPER.reach, HOPPER.reach) : home.x + a.dir * HOPPER.stroll;
			a.from = inst.x;
			a.to = clamp(goal, home.x - HOPPER.leash, home.x + HOPPER.leash);
			a.height = a.isHunting ? clamp(home.y - ghost.y, ...HOPPER.height) : HOPPER.height[0];
			a.dir = -a.dir;
			enter(a, "jump", HOPPER.jump);
			if (a.isHunting)
				sound("pop", vary(0.6));
			return;
		}
		face(inst, isNear(a, ghost) ? dx : a.dir);
		if (a.timer > 0)
			return;
		a.isHunting = Math.abs(dx) < HOPPER.start;
		act(a, a.isHunting);
		enter(a, "windup", HOPPER.windup);
	},

	Blaster(runtime, a, ghost, dt) {
		const { inst, home } = a;
		if (!isNear(a, ghost)) {
			act(a, false);
			a.state = "idle";
			return;
		}
		const dx = ghost.x - inst.x;
		face(inst, dx);
		if (a.state === "windup") {
			if (a.timer > 0)
				return;
			fireAt(runtime, "Plasma", { x: inst.x + BLASTER.gun.x * Math.sign(inst.width), y: inst.y + BLASTER.gun.y }, ghost);
			sound("laser", vary());
			a.timer = BLASTER.burst;
			if (--a.left > 0)
				return;
			act(a, false);
			enter(a, "idle", random(...BLASTER.gap));
			return;
		}
		if (Math.abs(dx) > BLASTER.keep)
			inst.x = clamp(inst.x + Math.sign(dx) * BLASTER.speed * dt, home.x - BLASTER.range, home.x + BLASTER.range);
		if (a.timer <= 0) {
			a.left = BLASTER.shots;
			act(a, true);
			enter(a, "windup", BLASTER.windup);
		}
	},

	Saucer(runtime, a, ghost, dt) {
		const { inst, home } = a;
		const dx = ghost.x - inst.x;
		inst.angle = Math.sin(a.phase * 2.2) * 0.12;
		if (a.zone) {
			const isGuarding = Math.abs(dx) < GUARD.radius;
			const y = isGuarding ? clamp(ghost.y, ...a.zone) : home.y + Math.sin(a.phase * 1.3) * 30;
			moveTo(inst, home.x + Math.sin(a.phase * 0.8) * 70, y, GUARD.speed * dt);
			act(a, isGuarding);
			return;
		}
		if (!isNear(a, ghost)) {
			act(a, false);
			moveTo(inst, home.x + Math.sin(a.phase) * 60, home.y + Math.sin(a.phase * 1.7) * 16, SAUCER.speed * 0.5 * dt);
			return;
		}
		// Проносится над призраком туда и обратно
		act(a, true);
		if (Math.abs(inst.x - ghost.x - a.dir * 190) < 20)
			a.dir = -a.dir;
		const x = clamp(ghost.x + a.dir * 190, home.x - SAUCER.leash, home.x + SAUCER.leash);
		if (moveTo(inst, x, clamp(ghost.y - SAUCER.above, ...SAUCER.y), SAUCER.speed * dt))
			a.dir = -a.dir;
		if (a.timer <= 0 && Math.abs(dx) < SAUCER.drop && ghost.y > inst.y + 60) {
			a.timer = random(...SAUCER.gap);
			fire(runtime, "Drop", inst.x, inst.y + SAUCER.hatch, Math.PI / 2);
			sound("laser", vary(0.7));
		}
	},

	Jelly(runtime, a, ghost, dt) {
		const { inst, home } = a;
		if (a.state === "charge") {
			inst.x += Math.sin(a.phase * 60) * 1.5;
			if (a.timer > 0)
				return;
			const pulse = runtime.objects.Pulse.createInstance("Aliens", inst.x, inst.y);
			pulse.isVisible = true;
			pulses.push({ inst: pulse, time: 0, owner: a });
			sound("zap", vary());
			act(a, false);
			enter(a, "idle", random(...JELLY.gap));
			return;
		}
		const isAwake = isNear(a, ghost);
		const x = isAwake ? clamp(ghost.x, home.x - JELLY.leash, home.x + JELLY.leash) : home.x;
		const y = isAwake ? ghost.y : home.y;
		face(inst, ghost.x - inst.x);
		moveTo(inst, x, clamp(y + Math.sin(a.phase * 2) * 40, 60, 360), JELLY.speed * dt);
		if (a.timer <= 0 && distance(inst, ghost) < JELLY.start) {
			act(a, true);
			enter(a, "charge", JELLY.charge);
			sound("woo", vary(1.6));
		}
	},

	Worm(runtime, a, ghost, dt) {
		const { inst } = a;
		switch (a.state) {
		case "idle":
			inst.y = WORM.hidden;
			if (a.timer <= 0 && Math.abs(ghost.x - inst.x) < WORM.near) {
				enter(a, "warn", WORM.warn);
				sound("charge", 0.8);
			}
			break;
		case "warn":
			// Из норы летит пыль: сейчас выскочит
			if (Math.random() < dt * 14)
				burst(runtime, inst.x + random(-30, 30), 372, 2);
			if (a.timer <= 0) {
				a.goal = clamp(ghost.y + WORM.head, ...WORM.raised);
				act(a, true);
				enter(a, "up");
				sound("spit", vary());
			}
			break;
		case "up":
			inst.y = Math.max(a.goal, inst.y - WORM.up * dt);
			if (inst.y === a.goal)
				enter(a, "stay", WORM.stay);
			break;
		case "stay":
			if (a.timer <= 0) {
				act(a, false);
				enter(a, "down");
			}
			break;
		case "down":
			inst.y = Math.min(WORM.hidden, inst.y + WORM.down * dt);
			if (inst.y === WORM.hidden)
				enter(a, "idle", WORM.gap);
			break;
		}
	}
};

// Разряд расширяется от медузы и ранит всё внутри круга
function updatePulses(ghost, dt) {
	pulses = pulses.filter(p => {
		p.time += dt;
		const k = clamp(p.time / JELLY.time);
		const radius = JELLY.radius * (0.3 + 0.7 * k);
		p.inst.setPosition(p.owner.inst.x, p.owner.inst.y);
		p.inst.setSize(radius * 2.2, radius * 2.2);
		p.inst.opacity = clamp((JELLY.time * 1.5 - p.time) * 5);
		const isLive = p.time < JELLY.time && !isHarmless(p.owner);
		if (isLive && distance(p.inst, ghost) < radius + 12)
			hurtGhost(ghost, p.inst);
		if (p.time < JELLY.time * 1.5 && !p.owner.isGone && p.owner.state !== "gone")
			return true;
		p.inst.destroy();
		return false;
	});
}
