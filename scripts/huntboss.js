// Босс лаборатории: охотник за привидениями. Стреляет сетями, засасывает пылесосом, раскидывает ловушки и прыгает.
// wait -> intro -> walk -> (nets | suck | traps | windup -> leap) -> walk ... -> down (сидит оглушённый, дальше escape.js)

import { award } from "./goods.js";
import { face, hurtGhost, isAlive } from "./ghost.js";
import { sound, music, vary, ambience } from "./audio.js";
import { say, hush } from "./speech.js";
import { burst } from "./sparks.js";
import { fireNet, shootNets, clearNets } from "./nets.js";
import { callDrone, retreatAll } from "./robots.js";
import { random, clamp, distanceToSegment } from "./geometry.js";

const HITS = 16;
const DRONE_CALL = 8;              // при таком остатке сил зовёт двух дронов
const HOME_OFFSET = 240;           // охотник ждёт правее центра арены
const START_DISTANCE = 190;
const HALF = 330;                  // докуда он ходит от центра
const GROUND_Y = 348;
const BODY_RADIUS = 56;
const BEAM_RADIUS = 72;
const KEEP = 270;                  // держится от призрака на таком расстоянии
const WALK_SPEED = 130;
const NOZZLE = { x: 78, y: 22 };
const ATTACKS = ["nets", "suck", "traps", "leap"];
const INTRO = "Далеко собрался, зелёный? Отсюда не сбегают!";
const DRONES = "Дроны, ко мне!";
const INTRO_TIME = 3;
const SHOUT_TIME = 1.6;

const NET_COUNT = 2;
const NET_PAUSE = 0.55;
const SUCK = { warm: 0.5, time: 2.4, reach: 430, angle: 0.5, pull: 185, turn: 1.1, bite: 62 };
const TRAPS = { gap: 190, y: 414, flight: 0.7, arm: 0.45, open: 1.4, height: 350, foot: 22, spread: 0.24 };
const LEAP = { windup: 0.6, time: 0.95, height: [70, 280] };

let boss, wind, center, state, timer, clock, health, lastShot, flash, turn, shout, shots, aim, leap;
let traps = [];

export const arenaX = () => center;
export const arenaCenter = () => (state === "wait" ? null : center);
export const isDefeated = () => state === "down";
export const isBossTalking = () => state !== "wait" && state !== "down";
export const getHunter = () => boss;

export function setupHuntBoss(runtime) {
	boss = runtime.objects.Hunter.getFirstInstance();
	wind = runtime.objects.Suction.getFirstInstance();
	wind.isVisible = false;
	center = boss.x - HOME_OFFSET;
	state = "wait";
	timer = clock = flash = turn = shout = shots = aim = 0;
	health = HITS;
	lastShot = -1;
	leap = null;
	traps = [];
	face(boss, -1);
	ambience("");
}

function enter(next, time, animation = "Stand") {
	state = next;
	timer = time;
	if (boss.animationName !== animation)
		boss.setAnimation(animation);
}

// Чем меньше сил, тем злее охотник
const rage = () => 1 - health / HITS;
const rest = () => enter("walk", 1.9 - rage() * 0.6, "Walk");
const isFighting = () => ["walk", "nets", "suck", "windup", "leap"].includes(state);
const nozzle = () => ({ x: boss.x + NOZZLE.x * Math.sign(boss.width), y: boss.y + NOZZLE.y });

export function updateHuntBoss(runtime, ghost, dt) {
	clock += dt;
	timer -= dt;
	flash -= dt;

	// Пока охотник не побеждён и клетки закрыты, с арены не уйти
	if (state !== "wait") {
		const half = runtime.viewportWidth / 2 - 48;
		ghost.x = clamp(ghost.x, center - half, center + half);
	}
	boss.colorRgb = flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
	if (state === "down")
		return;

	const toGhost = ghost.x - boss.x;
	if (state !== "leap" && state !== "suck" && Math.abs(toGhost) > 10)
		face(boss, toGhost);

	switch (state) {
	case "wait":
		if (ghost.x > center - START_DISTANCE && isAlive()) {
			enter("intro", INTRO_TIME);
			music("boss");
		}
		break;

	case "intro":
		say(runtime, boss, INTRO, ghost);
		if (timer <= 0) {
			hush();
			rest();
		}
		break;

	case "walk": {
		const goal = clamp(ghost.x + (Math.sign(-toGhost) || 1) * KEEP, center - HALF, center + HALF);
		boss.x += clamp(goal - boss.x, -WALK_SPEED * dt, WALK_SPEED * dt);
		const isStill = Math.abs(goal - boss.x) < 2;
		if (boss.animationName !== (isStill ? "Stand" : "Walk"))
			boss.setAnimation(isStill ? "Stand" : "Walk");
		if (timer <= 0 && isAlive())
			attack(runtime, ghost);
		break;
	}

	case "nets":
		if (timer <= 0) {
			const spread = shots % 2 ? 0.28 : 0;
			fireNet(runtime, nozzle(), ghost, spread);
			if (spread)
				fireNet(runtime, nozzle(), ghost, -spread);
			timer = NET_PAUSE;
			if (--shots <= 0)
				rest();
		}
		break;

	case "suck":
		suck(runtime, ghost, dt);
		break;

	case "windup":
		// Приседает и дрожит: пора улетать с места
		boss.x += Math.sin(clock * 60) * 2;
		if (timer <= 0) {
			// Вершина прыжка приходится на призрака
			const land = clamp(boss.x + (ghost.x - boss.x) * 2, center - HALF, center + HALF);
			leap = { from: boss.x, to: land, height: clamp(GROUND_Y - ghost.y, ...LEAP.height) };
			enter("leap", LEAP.time);
			sound("charge");
		}
		break;

	case "leap": {
		const k = clamp(1 - timer / LEAP.time);
		boss.setPosition(leap.from + (leap.to - leap.from) * k, GROUND_Y - leap.height * 4 * k * (1 - k));
		if (timer <= 0) {
			boss.y = GROUND_Y;
			burst(runtime, boss.x, GROUND_Y + 70, 8);
			sound("clank", 0.5);
			rest();
		}
		break;
	}
	}

	if (shout > 0) {
		shout -= dt;
		if (shout > 0)
			say(runtime, boss, DRONES, ghost);
		else
			hush();
	}
	updateTraps(ghost, dt);

	if (isFighting() && Math.hypot(ghost.x - boss.x, ghost.y - boss.y) < BODY_RADIUS + 25)
		hurtGhost(ghost, boss);
}

function attack(runtime, ghost) {
	switch (ATTACKS[turn++ % ATTACKS.length]) {
	case "nets":
		shots = NET_COUNT + Math.round(rage());
		enter("nets", 0.4);
		break;
	case "suck": {
		const n = nozzle();
		aim = Math.atan2(ghost.y - n.y, ghost.x - n.x);
		enter("suck", SUCK.time + SUCK.warm, "Suck");
		ambience("vacuum");
		break;
	}
	case "traps":
		for (const i of [-1, 0, 1]) throwTrap(runtime, clamp(ghost.x + i * TRAPS.gap, center - 390, center + 390));
		sound("throw");
		rest();
		break;
	case "leap":
		enter("windup", LEAP.windup);
		sound("roar", 1.7);
		break;
	}
}

// Струя медленно поворачивается за призраком и тянет его к раструбу
function suck(runtime, ghost, dt) {
	const n = nozzle();
	const dx = ghost.x - n.x, dy = ghost.y - n.y;
	const d = Math.hypot(dx, dy) || 1;
	const delta = angleDelta(aim, Math.atan2(dy, dx));
	aim += clamp(delta, -SUCK.turn * dt, SUCK.turn * dt);

	const power = clamp((SUCK.time + SUCK.warm - timer) / SUCK.warm);
	wind.isVisible = true;
	wind.setPosition(n.x, n.y);
	wind.setSize(SUCK.reach * (0.3 + 0.7 * power), 190);
	wind.angle = aim;
	wind.opacity = power * 0.8;

	if (power === 1 && d < SUCK.reach && Math.abs(delta) < SUCK.angle) {
		const pull = Math.min(d, SUCK.pull * dt);
		ghost.setPosition(ghost.x - dx / d * pull, ghost.y - dy / d * pull);
		if (d < SUCK.bite)
			hurtGhost(ghost, boss);
	}
	if (timer <= 0) {
		stopWind();
		rest();
	}
}

const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function stopWind() {
	wind.isVisible = false;
	ambience("");
}

function throwTrap(runtime, x) {
	const from = nozzle();
	const inst = runtime.objects.Trap.createInstance("Boss", from.x, from.y);
	inst.setAnimation("Closed");
	inst.isVisible = true;
	traps.push({ inst, light: null, from, x, time: 0, runtime });
}

function updateTraps(ghost, dt) {
	traps = traps.filter(t => {
		t.time += dt;
		const { inst } = t;
		const k = Math.min(1, t.time / TRAPS.flight);
		inst.setPosition(t.from.x + (t.x - t.from.x) * k, t.from.y + (TRAPS.y - t.from.y) * k - Math.sin(k * Math.PI) * 110);

		const open = t.time - TRAPS.flight - TRAPS.arm;
		if (open < 0)
			return true;
		if (!t.light) {
			inst.setAnimation("Open");
			sound("trap", vary(1.3));
			t.light = t.runtime.objects.TrapLight.createInstance("Boss", t.x, TRAPS.y - 6);
			t.light.isVisible = true;
			t.light.setSize(2 * (TRAPS.foot + TRAPS.height * TRAPS.spread), TRAPS.height);
		}
		t.light.opacity = Math.min(1, open * 6, (TRAPS.open - open) * 4) * 0.75;
		const up = TRAPS.y - ghost.y;
		if (up > 0 && up < TRAPS.height && Math.abs(ghost.x - t.x) < TRAPS.foot + up * TRAPS.spread)
			hurtGhost(ghost, inst);
		if (open < TRAPS.open)
			return true;
		removeTrap(t);
		return false;
	});
}

function removeTrap(t) {
	t.inst.destroy();
	t.light?.destroy();
}

// Луч рвёт сети и один раз за выстрел ранит охотника
export function hitHunter(runtime, from, to, shot) {
	shootNets(runtime, from, to);
	if (!isFighting() || shot === lastShot || distanceToSegment(boss, from, to) > BEAM_RADIUS)
		return;

	lastShot = shot;
	flash = 0.18;
	health--;
	sound("bosshit", vary());
	burst(runtime, boss.x, boss.y, 10);

	if (health === DRONE_CALL) {
		shout = SHOUT_TIME;
		for (const side of [-1, 1]) callDrone(runtime, center + side * 340, 70 + random(0, 40));
	}
	if (health === 0) {
		award("hunter");
		const ghost = runtime.objects.Ghost.getFirstInstance();
		stopWind();
		hush();
		clearNets(runtime, ghost);
		traps.forEach(removeTrap);
		traps = [];
		retreatAll();
		boss.y = GROUND_Y;
		enter("down", 0, "Down");
		music("");
		sound("bossdie");
	}
}
