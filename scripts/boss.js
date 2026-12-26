// Босс: огромный дух оленя, на котором сидят шесть злых духов. Перекрывает дорогу к дому, побеждается только лучом.
// wait -> intro -> hover -> (windup -> charge | spit) -> hover ... -> dying -> dead

import { face, hurtGhost, isAlive } from "./ghost.js";
import { sound, music, vary } from "./audio.js";
import { say, hush } from "./speech.js";
import { burst } from "./sparks.js";

// Места духов на олене: смещение от центра босса, когда он смотрит вправо
const SEATS = {
	Wolf: [-100, 52], Boar: [100, 52],      // плечи
	Owl: [-108, -116], Raven: [108, -116],  // рога
	Hare: [0, -92],                         // макушка
	Bat: [120, -44]                         // ухо
};
const HITS = 14;
const HITS_PER_SPIRIT = 2;      // столько ударов луча отрывают одного духа, последние добивают оленя
const BODY_Y = 50;              // центр тела ниже центра картинки: выше только рога, они не ранят
const ANTLERS_Y = -80;
const MOUTH_Y = 70;
const HOME_OFFSET = 240;        // босс стоит правее центра арены
const START_DISTANCE = 190;     // бой начинается, когда призрак настолько не долетел до центра арены
const BODY_RADIUS = 95;
const BEAM_RADIUS = 115;
const ORB_RADIUS = 46;
const ORB_SPEED = 190;
const CHARGE_SPEED = 480;
const INTRO = "Отдай грибок, малыш! Домой ты не попадёшь!";
const INTRO_TIME = 3;
const DYING_TIME = 2.2;

let boss, size, home, center, state, timer, clock, health, lastShot, flash, angle, scale, nextAttack;
let parts = [];
let orbs = [];

const isFighting = () => state !== "wait" && state !== "dead";
// Для погоды: calm, fight, won
export const bossPhase = () => state === "dead" ? "won" : isFighting() && state !== "dying" ? "fight" : "calm";
export const arenaX = () => center;
export const arenaCenter = () => (isFighting() ? center : null);

export function setupBoss(runtime) {
	boss = runtime.objects.Boss.getFirstInstance();
	size = { w: boss.width, h: boss.height };
	home = { x: boss.x, y: boss.y };
	center = boss.x - HOME_OFFSET;
	state = "wait";
	timer = clock = flash = angle = 0;
	health = HITS;
	lastShot = -1;
	scale = 1;
	nextAttack = "spit";
	parts = [];
	orbs = [];
}

function enter(next, time) {
	state = next;
	timer = time;
}

// Чем меньше духов осталось, тем злее босс
const rage = () => 1 - health / HITS;

export function updateBoss(runtime, ghost, dt) {
	if (state === "dead")
		return;
	if (parts.length === 0 && state === "wait")
		createParts(runtime);

	clock += dt;
	timer -= dt;
	flash -= dt;

	if (isFighting())
		keepInArena(runtime, ghost);

	switch (state) {
	case "wait":
		if (ghost.x > center - START_DISTANCE && isAlive()) {
			enter("intro", INTRO_TIME);
			sound("roar");
			music("boss");
		}
		break;

	case "intro":
		say(runtime, boss, INTRO, ghost);
		if (timer <= 0) {
			hush();
			enter("hover", 1);
		}
		break;

	case "hover":
		glide(home.x, home.y + Math.sin(clock * 1.4) * 60, 2.5, dt);
		if (timer <= 0 && isAlive()) {
			if (nextAttack === "spit") {
				spit(runtime, ghost);
				enter("hover", 2.4 - rage());
				nextAttack = "charge";
			} else {
				boss.setAnimation("Angry");
				enter("windup", 0.9 - rage() * 0.25);
				sound("roar", 1.35);
				nextAttack = "spit";
			}
		}
		break;

	case "windup":
		// Дрожит и пятится: пора уворачиваться
		boss.x = home.x + 25 + Math.sin(clock * 60) * 5;
		if (timer <= 0) {
			angle = Math.atan2(ghost.y - boss.y - BODY_Y, ghost.x - boss.x);
			enter("charge", 0.95);
			sound("charge");
		}
		break;

	case "charge": {
		const speed = CHARGE_SPEED * (1 + rage() * 0.3);
		boss.x = Math.max(center - 330, Math.min(center + 330, boss.x + Math.cos(angle) * speed * dt));
		boss.y = Math.max(70, Math.min(310, boss.y + Math.sin(angle) * speed * dt));
		if (timer <= 0) {
			boss.setAnimation("Idle");
			enter("hover", 2.2 - rage() * 0.8);
		}
		break;
	}

	case "dying":
		boss.x += Math.sin(clock * 70) * 4;
		scale = Math.max(0.15, scale - 0.3 * dt);
		boss.opacity = Math.min(1, timer / 0.8);
		if (Math.random() < dt * 9)
			burst(runtime, boss.x + (Math.random() - 0.5) * 180 * scale, boss.y + (Math.random() - 0.5) * 180 * scale, 8);
		if (timer <= 0) {
			burst(runtime, boss.x, boss.y, 30);
			boss.isVisible = false;
			state = "dead";
			music("forest");
		}
		break;
	}

	const side = state === "charge" ? Math.sign(Math.cos(angle)) || -1 : Math.sign(ghost.x - boss.x) || -1;
	const pulse = 1 + Math.sin(clock * 3) * 0.015;
	boss.setSize(size.w * scale * pulse * side, size.h * scale * (2 - pulse));
	boss.colorRgb = flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];

	updateParts(ghost, side, dt);
	updateOrbs(ghost, dt);

	const isDangerous = state === "hover" || state === "windup" || state === "charge";
	if (isDangerous && Math.hypot(ghost.x - boss.x, ghost.y - boss.y - BODY_Y * scale) < BODY_RADIUS * scale + 30)
		hurtGhost(ghost, boss);
}

function glide(x, y, rate, dt) {
	const k = 1 - Math.exp(-rate * dt);
	boss.setPosition(boss.x + (x - boss.x) * k, boss.y + (y - boss.y) * k);
}

// Пока босс жив, мимо него не пролететь
function keepInArena(runtime, ghost) {
	const half = runtime.viewportWidth / 2 - 48;
	ghost.x = Math.max(center - half, Math.min(center + half, ghost.x));
}

function createParts(runtime) {
	parts = Object.entries(SEATS).map(([kind, seat]) => {
		const inst = runtime.objects.Spirit.createInstance("Boss", boss.x, boss.y);
		inst.setAnimation(kind);
		inst.opacity = 1;
		return { inst, seat, free: 0 };
	});
}

function updateParts(ghost, side, dt) {
	for (const p of parts) {
		const { inst } = p;
		if (p.free > 0) {
			// Оторвавшийся дух испаряется
			p.free -= dt;
			inst.y -= 90 * dt;
			inst.height += 90 * dt;
			inst.opacity = Math.max(0, p.free / 0.7);
			if (p.free <= 0) {
				inst.destroy();
				p.isGone = true;
			}
			continue;
		}
		// Сидит на месте и чуть подпрыгивает
		const hop = Math.abs(Math.sin(clock * 2.6 + p.seat[0])) * 5;
		inst.setPosition(boss.x + p.seat[0] * side * scale, boss.y + p.seat[1] * scale - hop);
		face(inst, ghost.x - inst.x);
	}
	parts = parts.filter(p => !p.isGone);
}

function spit(runtime, ghost) {
	sound("spit", vary());
	const count = 3 + Math.round(rage() * 2);
	const x = boss.x + Math.sign(boss.width) * 20;
	const y = boss.y + MOUTH_Y * scale;
	const aim = Math.atan2(ghost.y - y, ghost.x - x);
	for (let i = 0; i < count; i++) {
		const a = aim + (i - (count - 1) / 2) * 0.32;
		const inst = runtime.objects.Orb.createInstance("Layer 0", x, y);
		inst.isVisible = true;
		face(inst, Math.cos(a));
		orbs.push({ inst, vx: Math.cos(a) * ORB_SPEED, vy: Math.sin(a) * ORB_SPEED, life: 6 });
	}
}

function updateOrbs(ghost, dt) {
	for (const o of orbs) {
		o.life -= dt;
		o.inst.setPosition(o.inst.x + o.vx * dt, o.inst.y + o.vy * dt);
		if (Math.hypot(ghost.x - o.inst.x, ghost.y - o.inst.y) < ORB_RADIUS && hurtGhost(ghost, o.inst))
			o.life = 0;
	}
	clearOrbs(o => o.life <= 0);
}

function clearOrbs(isDone) {
	orbs = orbs.filter(o => {
		if (!isDone(o))
			return true;
		o.inst.destroy();
		return false;
	});
}

function distanceToSegment(p, a, b) {
	const lx = b.x - a.x, ly = b.y - a.y;
	const t = Math.max(0, Math.min(1, ((p.x - a.x) * lx + (p.y - a.y) * ly) / (lx * lx + ly * ly || 1)));
	return Math.hypot(p.x - a.x - lx * t, p.y - a.y - ly * t);
}

// Луч сбивает снаряды и один раз за выстрел ранит босса
export function hitBoss(runtime, from, to, shot) {
	if (state !== "hover" && state !== "windup" && state !== "charge")
		return;

	clearOrbs(o => {
		const isHit = distanceToSegment(o.inst, from, to) < 32;
		if (isHit)
			burst(runtime, o.inst.x, o.inst.y, 6);
		return isHit;
	});

	const isHit = [BODY_Y, ANTLERS_Y].some(dy => distanceToSegment({ x: boss.x, y: boss.y + dy * scale }, from, to) < BEAM_RADIUS * scale);
	if (shot === lastShot || !isHit)
		return;

	lastShot = shot;
	flash = 0.18;
	sound("bosshit", vary());
	health--;
	burst(runtime, boss.x, boss.y, 10);

	const attached = parts.filter(p => p.free === 0);
	if (health % HITS_PER_SPIRIT === 0 && attached.length > 0) {
		const torn = attached[Math.floor(Math.random() * attached.length)];
		torn.free = 0.7;
		torn.inst.colorRgb = [0.55, 1, 0.6];
		burst(runtime, torn.inst.x, torn.inst.y);
		scale -= 0.05;
	}
	if (health === 0) {
		clearOrbs(() => true);
		boss.setAnimation("Angry");
		enter("dying", DYING_TIME);
		music("");
		sound("bossdie");
	}
}
