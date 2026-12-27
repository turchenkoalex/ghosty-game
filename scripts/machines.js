// Злые машины завода. Луч ломает их: машина дымит, падает и гаснет.
// Car: подъезжает, сигналит и прыгает на призрака
// Tractor: держится поодаль и кидает ковшом гайки (летят как мусор, trash.js)
// Roller: медленный и крепкий, едет под призрака и пускает вверх горячий пар
// Crane: крюк на тросе качается под потолком и дотягивается до призрака
// Saw: летающая пила, прицеливается и бросается. С тегами flier и walker — часовой, встаёт на пути
// Welder: летающий сварщик, стреляет искрами

import { face, hurtGhost } from "./ghost.js";
import { sound, vary } from "./audio.js";
import { throwAt } from "./trash.js";
import { burst } from "./sparks.js";
import { random, clamp, pick, distance, distanceToSegment } from "./geometry.js";

const HEALTH = { Car: 1, Tractor: 2, Roller: 3, Crane: 2, Saw: 1, Welder: 1 };
const TOUCH = { Car: 52, Tractor: 60, Roller: 62, Crane: 46, Saw: 48, Welder: 44 };
const WHEELS = ["Car", "Tractor", "Roller"];
const ROAD_Y = 348;                // центр машины, которая стоит на полу
const NOTICE = 440;
const CAR = { speed: 95, leash: 420, start: 330, windup: 0.55, jump: 0.95, height: [60, 270], rest: [1.3, 2.1] };
const TRACTOR = { speed: 80, keep: 250, range: 260, windup: 0.5, gap: [2.2, 3.2], scoop: { x: 60, y: -30 } };
const ROLLER = { speed: 62, range: 330, gap: [1.5, 2.2], pipe: { x: 14, y: -50 } };
const CRANE = { top: 58, swing: 0.75, rate: 1.7, reach: [130, 320], grow: 130, ride: 45, range: 130, hook: 26 };
const SAW = { aim: 0.55, start: 340, dash: 430, time: 0.85, home: 150, rest: [1.2, 2] };
const GUARD = { radius: 430, speed: 118, flier: [48, 260], walker: [220, 425] };   // высоты для центра призрака
const WELDER = { keep: 250, above: 50, speed: 110, leash: 420, windup: 0.5, gap: [2, 2.9], torch: { x: 62, y: 20 } };
const SHOTS = { Spark: { speed: 250, life: 3, radius: 32 }, Puff: { speed: 135, life: 2.2, radius: 38 } };
const SHOT_BEAM = 32;
const FALL = 900;
const WRECK_TIME = 1.2;
const LAYER = "Machines";

let machines = [];
let shots = [];

function add(inst, kind, cable = null) {
	machines.push({
		inst, kind, cable, zone: inst.hasTags("flier") ? GUARD.flier : inst.hasTags("walker") ? GUARD.walker : null,
		home: { x: inst.x, y: inst.y }, state: "idle", timer: random(0.3, 1), health: HEALTH[kind],
		vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, phase: random(0, 6), length: CRANE.reach[0], flash: 0, lastShot: -1
	});
}

export function setupMachines(runtime) {
	machines = [];
	shots = [];
	const cables = runtime.objects.Cable.getAllInstances();
	for (const inst of runtime.objects.Machine.getAllInstances())
		add(inst, inst.animationName, inst.animationName === "Crane" ? cables.find(c => Math.abs(c.x - inst.x) < 2) : null);
}

// Директор вызывает машину на арену
export function callCar(runtime, x) {
	const inst = runtime.objects.Machine.createInstance(LAYER, x, ROAD_Y);
	inst.setAnimation("Car");
	add(inst, "Car");
}

export function updateMachines(runtime, ghost, dt) {
	for (const m of machines) {
		m.phase += dt;
		m.flash -= dt;
		m.timer -= dt;
		if (m.state === "wreck")
			fall(runtime, m, dt);
		else if (!m.isRetired)
			MOVES[m.kind](runtime, m, ghost, dt);
		if (m.state !== "wreck")
			m.inst.colorRgb = m.flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
	}
	machines = machines.filter(m => !m.isGone);
}

// Машины глохнут: позади точки сохранения и после победы
export function retreatAll() {
	for (const m of machines) {
		m.isRetired = true;
		act(m, false);
	}
}

const isHarmless = m => m.state === "wreck" || m.isRetired;

export function findAttacker(ghost) {
	const m = machines.find(m => !isHarmless(m) && Math.hypot(m.inst.x - ghost.x, m.inst.y + (m.kind === "Crane" ? CRANE.hook : 0) - ghost.y) < TOUCH[m.kind]);
	return m && {
		inst: m.inst,
		retreat() {
			if (m.kind === "Saw")
				enter(m, "home");
		}
	};
}

// Луч: один удар за выстрел, заодно сбивает искры и пар. Возвращает места попаданий для искр
export function breakAlong(a, b, radius, shot) {
	const spots = [];
	shots = shots.filter(s => {
		if (distanceToSegment(s.inst, a, b) > SHOT_BEAM)
			return true;
		spots.push({ x: s.inst.x, y: s.inst.y });
		s.inst.destroy();
		return false;
	});
	for (const m of machines) {
		if (isHarmless(m) || m.lastShot === shot || distanceToSegment(m.inst, a, b) > radius)
			continue;
		m.lastShot = shot;
		m.flash = 0.18;
		m.health--;
		spots.push({ x: m.inst.x, y: m.inst.y });
		sound(m.health > 0 ? "clank" : "crash", vary());
		if (m.health === 0)
			wreck(m);
	}
	return spots;
}

function wreck(m) {
	act(m, false);
	enter(m, "wreck", WRECK_TIME);
	m.vy = -120;
	m.inst.colorRgb = [0.5, 0.45, 0.5];
	if (m.cable) {
		m.cable.isVisible = false;
		m.cable = null;
	}
}

function enter(m, state, timer = 0) {
	m.state = state;
	m.timer = timer;
}

// Атакующая анимация: красные глаза
function act(m, isActive) {
	if (m.isActing === isActive)
		return;
	m.isActing = isActive;
	m.inst.setAnimation(m.kind + (isActive ? "Act" : ""));
}

function fall(runtime, m, dt) {
	const { inst } = m;
	if (inst.y < ROAD_Y) {
		m.vy += FALL * dt;
		inst.y = Math.min(ROAD_Y, inst.y + m.vy * dt);
		if (!WHEELS.includes(m.kind))
			inst.angle += 2.5 * m.dir * dt;
		m.timer = WRECK_TIME;
		return;
	}
	inst.opacity = Math.min(1, m.timer * 2);
	if (Math.random() < dt * 5)
		burst(runtime, inst.x + random(-30, 30), inst.y, 2);
	if (m.timer <= 0) {
		inst.destroy();
		m.isGone = true;
	}
}

function moveTo(inst, x, y, step) {
	const d = Math.hypot(x - inst.x, y - inst.y);
	const k = d <= step ? 1 : step / d;
	inst.setPosition(inst.x + (x - inst.x) * k, inst.y + (y - inst.y) * k);
	return k === 1;
}

// ---- снаряды: искра летит прямо, пар поднимается

function shoot(runtime, kind, x, y, angle) {
	const inst = runtime.objects.Shot.createInstance("Layer 0", x, y);
	inst.setAnimation(kind);
	inst.isVisible = true;
	const { speed, life } = SHOTS[kind];
	shots.push({ inst, kind, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life });
}

export const fireSpark = (runtime, x, y, angle) => shoot(runtime, "Spark", x, y, angle);

export function updateShots(ghost, dt) {
	shots = shots.filter(s => {
		const { inst } = s;
		s.life -= dt;
		inst.setPosition(inst.x + s.vx * dt, inst.y + s.vy * dt);
		inst.opacity = clamp(s.life * 3);
		if (s.life > 0 && !(distance(inst, ghost) < SHOTS[s.kind].radius && hurtGhost(ghost, inst)))
			return true;
		inst.destroy();
		return false;
	});
}

export function clearShots(runtime) {
	for (const s of shots) {
		burst(runtime, s.inst.x, s.inst.y, 4);
		s.inst.destroy();
	}
	shots = [];
}

const isNear = (m, ghost) => Math.abs(ghost.x - m.inst.x) < NOTICE;

// Едет к точке, но не дальше range от своего места
function drive(m, goal, speed, range, dt) {
	const x = clamp(goal, m.home.x - range, m.home.x + range);
	m.inst.x += clamp(x - m.inst.x, -speed * dt, speed * dt);
}

const MOVES = {
	Car(runtime, m, ghost, dt) {
		const { inst, home } = m;
		const dx = ghost.x - inst.x;
		if (m.state === "jump") {
			const k = clamp(1 - m.timer / CAR.jump);
			inst.setPosition(m.from + (m.to - m.from) * k, home.y - m.height * 4 * k * (1 - k));
			inst.angle = (k - 0.5) * 0.7 * Math.sign(inst.width);
			if (m.timer <= 0) {
				inst.y = home.y;
				inst.angle = 0;
				act(m, false);
				sound("clank", 0.5);
				enter(m, "idle", random(...CAR.rest));
			}
		} else if (m.state === "windup") {
			inst.x += Math.sin(m.phase * 60) * 1.5;
			if (m.timer > 0)
				return;
			// Вершина прыжка приходится на призрака
			m.from = inst.x;
			m.to = clamp(inst.x + dx * 2, home.x - CAR.leash, home.x + CAR.leash);
			m.height = clamp(home.y - ghost.y, ...CAR.height);
			enter(m, "jump", CAR.jump);
			sound("charge", 1.5);
		} else if (isNear(m, ghost)) {
			face(inst, dx);
			drive(m, ghost.x, CAR.speed, CAR.leash, dt);
			if (m.timer <= 0 && Math.abs(dx) < CAR.start) {
				act(m, true);
				enter(m, "windup", CAR.windup);
				sound("horn", vary());
			}
		} else {
			// Катается туда и обратно
			drive(m, home.x + m.dir * 110, CAR.speed * 0.6, 110, dt);
			face(inst, m.dir);
			if (Math.abs(inst.x - home.x - m.dir * 110) < 2)
				m.dir = -m.dir;
		}
	},

	Tractor(runtime, m, ghost, dt) {
		const { inst } = m;
		if (!isNear(m, ghost)) {
			act(m, false);
			m.state = "idle";
			return;
		}
		const dx = ghost.x - inst.x;
		face(inst, dx);
		if (m.state === "windup") {
			if (m.timer > 0)
				return;
			throwAt(runtime, { x: inst.x + TRACTOR.scoop.x * Math.sign(inst.width), y: inst.y + TRACTOR.scoop.y }, ghost, pick(["Nut", "Gear"]));
			act(m, false);
			enter(m, "idle", random(...TRACTOR.gap));
			return;
		}
		if (Math.abs(dx) > TRACTOR.keep)
			drive(m, ghost.x, TRACTOR.speed, TRACTOR.range, dt);
		if (m.timer <= 0) {
			act(m, true);
			enter(m, "windup", TRACTOR.windup);
		}
	},

	Roller(runtime, m, ghost, dt) {
		const { inst } = m;
		const isAwake = isNear(m, ghost);
		act(m, isAwake);
		if (!isAwake)
			return;
		if (Math.abs(ghost.x - inst.x) > 12)
			face(inst, ghost.x - inst.x);
		drive(m, ghost.x, ROLLER.speed, ROLLER.range, dt);
		if (m.timer <= 0) {
			m.timer = random(...ROLLER.gap);
			shoot(runtime, "Puff", inst.x + ROLLER.pipe.x * Math.sign(inst.width), inst.y + ROLLER.pipe.y, -Math.PI / 2 + random(-0.25, 0.25));
			sound("poof", vary(1.4));
		}
	},

	Crane(runtime, m, ghost, dt) {
		const { inst, home } = m;
		const isAwake = isNear(m, ghost);
		act(m, isAwake);
		m.pivot ??= home.x;
		if (isAwake)
			m.pivot = clamp(m.pivot + clamp(ghost.x - m.pivot, -CRANE.ride * dt, CRANE.ride * dt), home.x - CRANE.range, home.x + CRANE.range);
		const goal = isAwake ? clamp(ghost.y - CRANE.top - CRANE.hook, ...CRANE.reach) : CRANE.reach[0];
		m.length += clamp(goal - m.length, -CRANE.grow * dt, CRANE.grow * dt);
		const angle = Math.sin(m.phase * CRANE.rate) * CRANE.swing;
		inst.setPosition(m.pivot + Math.sin(angle) * m.length, CRANE.top + Math.cos(angle) * m.length);
		inst.angle = -angle;
		m.cable.setPosition(m.pivot, CRANE.top);
		m.cable.angle = -angle;
		m.cable.height = Math.max(1, m.length - 68);
	},

	Saw(runtime, m, ghost, dt) {
		const { inst, home } = m;
		if (m.state === "home") {
			act(m, false);
			if (moveTo(inst, home.x, home.y, SAW.home * dt)) {
				m.phase = 0;
				enter(m, "idle", random(...SAW.rest));
			}
		} else if (m.zone) {
			const isGuarding = Math.abs(ghost.x - inst.x) < GUARD.radius;
			const y = isGuarding ? clamp(ghost.y, ...m.zone) : home.y + Math.sin(m.phase * 1.3) * 30;
			moveTo(inst, home.x + Math.sin(m.phase * 0.8) * 70, y, GUARD.speed * dt);
			face(inst, ghost.x - inst.x);
			act(m, isGuarding);
		} else if (m.state === "idle") {
			moveTo(inst, home.x + Math.sin(m.phase) * 50, home.y + Math.sin(m.phase * 1.7) * 18, SAW.home * dt);
			face(inst, ghost.x - inst.x);
			if (m.timer <= 0 && distance(inst, ghost) < SAW.start) {
				act(m, true);
				enter(m, "aim", SAW.aim);
				sound("zap", vary(1.4));
			}
		} else if (m.state === "aim") {
			inst.x += Math.sin(m.phase * 60) * 2;
			if (m.timer <= 0) {
				const angle = Math.atan2(ghost.y - inst.y, ghost.x - inst.x);
				m.vx = Math.cos(angle) * SAW.dash;
				m.vy = Math.sin(angle) * SAW.dash;
				enter(m, "dash", SAW.time);
			}
		} else {
			inst.setPosition(inst.x + m.vx * dt, clamp(inst.y + m.vy * dt, 60, 390));
			if (m.timer <= 0)
				enter(m, "home");
		}
	},

	Welder(runtime, m, ghost, dt) {
		const { inst, home } = m;
		if (!isNear(m, ghost)) {
			act(m, false);
			m.state = "idle";
			moveTo(inst, home.x + Math.sin(m.phase) * 40, home.y + Math.sin(m.phase * 1.7) * 14, WELDER.speed * dt);
			return;
		}
		const dx = ghost.x - inst.x;
		face(inst, dx);
		const x = clamp(ghost.x - Math.sign(dx || 1) * WELDER.keep, home.x - WELDER.leash, home.x + WELDER.leash);
		moveTo(inst, x, clamp(ghost.y - WELDER.above + Math.sin(m.phase * 2) * 24, 70, 330), WELDER.speed * (m.state === "windup" ? 0.3 : 1) * dt);
		if (m.timer > 0)
			return;
		if (m.state === "windup") {
			const from = { x: inst.x + WELDER.torch.x * Math.sign(inst.width), y: inst.y + WELDER.torch.y };
			fireSpark(runtime, from.x, from.y, Math.atan2(ghost.y - from.y, ghost.x - from.x));
			sound("zap", vary(1.2));
			act(m, false);
			enter(m, "idle", random(...WELDER.gap));
		} else {
			act(m, true);
			enter(m, "windup", WELDER.windup);
		}
	}
};
