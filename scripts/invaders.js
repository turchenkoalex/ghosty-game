// Босс Луны: те самые инопланетяне, что украли братишку.
// Сначала тарелка: плазма веером, пролёт с бомбами, луч сверху. Подбитая падает, и из неё выпрыгивают Бип и Буп:
// Бип летает на ранце и стреляет, Буп скачет по земле. Побеждённый садится и грустит.
// wait -> intro -> hover -> (fan | cross -> bomb | aim -> beam) -> hover ... -> crash -> crew -> dead

import { face, hurtGhost, isAlive } from "./ghost.js";
import { sound, music, vary } from "./audio.js";
import { say, sayAt, hush } from "./speech.js";
import { burst } from "./sparks.js";
import { fire, fireAt, clearShots } from "./shots.js";
import { setupSnacks, dropSnack, updateSnacks, clearSnacks } from "./snacks.js";
import { retreatAliens } from "./aliens.js";
import { puff, updateSmoke } from "./flight.js";
import { random, clamp, distance, distanceToSegment, moveTo } from "./geometry.js";

const SHIP_HITS = 10;
const CREW_HITS = 4;
const HOME_OFFSET = 180;           // тарелка ждёт правее центра арены
const START_DISTANCE = 270;
const HALF = 330;
const INTRO_TIME = 2.6;
const ATTACKS = ["fan", "beam", "bomb"];
const HOVER = { y: 130, sway: 32, keep: 250, speed: 150 };
const FAN = { spread: 0.3, hatch: 60 };
const BOMB = { y: 92, speed: 290, step: 0.52 };
const BEAM = { aim: 1.5, lock: 0.7, time: 1.1, y: 105, hatch: 52, ground: 405, half: [20, 92] };
const BODY = { x: 125, y: 58 };    // полуоси тарелки для касания
const HULL = [-70, 0, 70];         // точки корпуса для луча призрака
const HULL_RADIUS = 58;
const CRASH = { time: 1.6, x: 130, y: 352 };
const BIP = { keep: 270, speed: 125, y: [90, 250], windup: 0.55, gap: [1.6, 2.3], gun: { x: 58, y: 4 } };
const BUP = { y: 350, windup: 0.55, jump: 1.25, reach: 300, height: [60, 230], rest: [0.8, 1.4] };
const CREW_BEAM = 50;
const CREW_TOUCH = 48;
const SAD_Y = 356;
const CAPTIVE = { x: 300, width: 115 };       // в капсулу с братишкой Буп не прыгает
const INTRO = [
	["ship", "Бип! Он нас нашёл! Как он сюда долетел?!"],
	["kid", "Братик, я здесь! Вытащи меня!"],
	["ship", "Подарок наш! И смотри: затмение! Бип!"]
];
const CRASH_LINE = "Бип! Тарелка всё... Сами справимся!";
const CRASH_LINE_TIME = 2;

let ship, tractor, kid, crew, center, state, timer, clock, health, lastShot, flash, turn, line, dir, nextBomb, crashFrom, shout;

const isShip = () => ["hover", "fan", "cross", "bomb", "aim", "beam"].includes(state);
export const arenaX = () => center;
export const arenaCenter = () => (state === "wait" ? null : center);
export const isDefeated = () => state === "dead";
export const arenaPhase = () => (state === "wait" ? "wait" : state === "dead" ? "won" : "fight");

export function setupInvaders(runtime) {
	const tagged = (name, tag) => runtime.objects[name].getAllInstances().find(q => q.hasTags(tag));
	ship = tagged("Ufo", "boss");
	kid = tagged("Family", "arena");
	tractor = runtime.objects.UfoBeam.getFirstInstance();
	tractor.isVisible = false;
	face(kid, -1);
	center = ship.x - HOME_OFFSET;
	crew = ["bip", "bup"].map(tag => ({ tag, inst: tagged("Invader", tag), hits: CREW_HITS, state: "idle", timer: 1, lastShot: -1, flash: 0 }));
	setupSnacks();
	state = "wait";
	timer = clock = flash = turn = line = shout = 0;
	health = SHIP_HITS;
	lastShot = -1;
	dir = -1;
}

function enter(next, time = 0) {
	state = next;
	timer = time;
}

// Чем меньше сил, тем чаще атаки
const rage = () => 1 - health / SHIP_HITS;
const rest = () => enter("hover", 1.4 - rage() * 0.4);

export function updateInvaders(runtime, ghost, dt) {
	if (state === "dead")
		return;
	clock += dt;
	timer -= dt;
	flash -= dt;
	kid.y = 342 + Math.sin(clock * 2.4) * 5;

	// Пока бой идёт, с арены не улететь
	if (state !== "wait") {
		const half = runtime.viewportWidth / 2 - 48;
		ghost.x = clamp(ghost.x, center - half, center + half);
	}
	SHIP[state]?.(runtime, ghost, dt);
	ship.colorRgb = flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
	updateSmoke(dt);
	updateSnacks(ghost, dt);

	// Перед лучом тарелка зависает над призраком: замах не ранит
	if (isShip() && state !== "aim" && Math.hypot((ghost.x - ship.x) / BODY.x, (ghost.y - ship.y) / BODY.y) < 1)
		hurtGhost(ghost, ship);
}

function glide(x, y, rate, dt) {
	const k = 1 - Math.exp(-rate * dt);
	ship.setPosition(ship.x + (x - ship.x) * k, ship.y + (y - ship.y) * k);
}

const sayShip = text => sayAt(ship, text, clamp(ship.x, center - 258, center + 258), ship.y + 130, "", -1);

const SHIP = {
	wait(runtime, ghost) {
		ship.y = 150 + Math.sin(clock * 1.6) * 8;
		if (ghost.x > center - START_DISTANCE && isAlive()) {
			enter("intro", INTRO_TIME);
			music("boss");
			sound("ufo", 0.8);
		}
	},

	intro(runtime, ghost) {
		ship.y = 150 + Math.sin(clock * 1.6) * 8;
		if (INTRO[line][0] === "ship")
			sayShip(INTRO[line][1]);
		else
			say(runtime, kid, INTRO[line][1], ghost);
		if (timer > 0)
			return;
		hush();
		timer = INTRO_TIME;
		if (++line === INTRO.length)
			rest();
	},

	hover(runtime, ghost, dt) {
		// Держится сбоку от призрака, с той стороны, где больше места
		const side = ghost.x > center ? -1 : 1;
		moveTo(ship, clamp(ghost.x + side * HOVER.keep, center - HALF, center + HALF), HOVER.y + Math.sin(clock * 1.6) * HOVER.sway, HOVER.speed * dt);
		ship.angle = Math.sin(clock * 2) * 0.05;
		if (timer > 0 || !isAlive())
			return;
		switch (ATTACKS[turn++ % ATTACKS.length]) {
		case "fan":
			enter("fan", 0.6);
			sound("zap", 0.7);
			break;
		case "bomb":
			dir = ship.x > center ? -1 : 1;
			enter("cross", 1.1);
			sound("horn", 1.5);
			break;
		case "beam":
			enter("aim", BEAM.aim - rage() * 0.2);
			sound("ufo", 1.3);
			break;
		}
	},

	// Дрожит и выпускает плазму веером, между лучами веера можно проскочить
	fan(runtime, ghost) {
		ship.x += Math.sin(clock * 60) * 2;
		if (timer > 0)
			return;
		const from = { x: ship.x, y: ship.y + FAN.hatch };
		for (const k of rage() > 0.6 ? [-1.5, -0.5, 0.5, 1.5] : [-1, 0, 1]) fireAt(runtime, "Plasma", from, ghost, k * FAN.spread);
		sound("laser", 0.8);
		rest();
	},

	// Отлетает к краю, потом проносится над ареной и роняет плазму через равные промежутки
	cross(runtime, ghost, dt) {
		glide(center - dir * HALF, BOMB.y, 4, dt);
		if (timer <= 0) {
			nextBomb = 0;
			enter("bomb");
		}
	},

	bomb(runtime, ghost, dt) {
		ship.x += dir * BOMB.speed * dt;
		ship.angle = dir * 0.12;
		nextBomb -= dt;
		if (nextBomb <= 0) {
			nextBomb = BOMB.step;
			fire(runtime, "Drop", ship.x, ship.y + FAN.hatch, Math.PI / 2);
			sound("laser", 0.6);
		}
		if ((ship.x - center) * dir > HALF)
			rest();
	},

	// Встаёт над призраком, замирает и дрожит: пора улетать вбок
	aim(runtime, ghost, dt) {
		ship.angle = 0;
		if (timer > BEAM.lock)
			glide(clamp(ghost.x, center - HALF, center + HALF), BEAM.y, 6, dt);
		else
			ship.x += Math.sin(clock * 60) * 2;
		if (timer <= 0) {
			enter("beam", BEAM.time);
			sound("trap", 0.7);
		}
	},

	beam(runtime, ghost) {
		const top = ship.y + BEAM.hatch;
		tractor.isVisible = timer > 0;
		tractor.setPosition(ship.x, top);
		tractor.setSize(BEAM.half[1] * 2, BEAM.ground - top);
		tractor.opacity = clamp(Math.min(timer * 5, (BEAM.time - timer) * 8)) * 0.8;
		const k = (ghost.y - top) / (BEAM.ground - top);
		if (k > 0 && Math.abs(ghost.x - ship.x) < BEAM.half[0] + (BEAM.half[1] - BEAM.half[0]) * k)
			hurtGhost(ghost, ship);
		if (timer <= 0)
			rest();
	},

	// Тарелка падает, экипаж выпрыгивает
	crash(runtime, ghost) {
		const k = clamp(1 - timer / CRASH.time);
		ship.setPosition(crashFrom.x + (center + CRASH.x - crashFrom.x) * k, crashFrom.y + (CRASH.y - crashFrom.y) * k * k);
		ship.angle = Math.sin(k * 9) * 0.25 * (1 - k);
		puff(ship.x, ship.y, 0.09);
		if (timer > 0)
			return;
		ship.setAnimation("Wreck");
		ship.angle = 0.06;
		sound("crash", 0.6);
		burst(runtime, ship.x, ship.y + 30, 20);
		for (const c of crew) {
			c.inst.isVisible = true;
			c.inst.setPosition(ship.x + (c.tag === "bip" ? 30 : -40), ship.y - 40);
			c.timer = CRASH_LINE_TIME;
		}
		dropSnack(runtime, ship.x, ship.y - 60, ship.x > ghost.x ? center - 60 : center + 40);
		shout = CRASH_LINE_TIME;
		enter("crew");
	},

	crew(runtime, ghost, dt) {
		puff(ship.x + 30, ship.y - 30, 0.4);
		if (shout > 0) {
			shout -= dt;
			if (shout > 0)
				say(runtime, crew[0].inst, CRASH_LINE, ghost);
			else
				hush();
		}
		for (const c of crew) {
			c.timer -= dt;
			c.flash -= dt;
			c.inst.colorRgb = c.flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
			if (c.state === "sad") {
				c.inst.y = Math.min(SAD_Y, c.inst.y + 260 * dt);
				continue;
			}
			if (Math.abs(ghost.x - c.inst.x) > 12)
				face(c.inst, ghost.x - c.inst.x);
			CREW[c.tag](runtime, c, ghost, dt);
			if (c.state !== "windup" && distance(c.inst, ghost) < CREW_TOUCH && shout <= 0)
				hurtGhost(ghost, c.inst);
		}
	}
};

const pose = (c, suffix) => {
	const name = (c.tag === "bip" ? "Bip" : "Bup") + suffix;
	if (c.inst.animationName !== name)
		c.inst.setAnimation(name);
};

const CREW = {
	bip(runtime, c, ghost, dt) {
		const { inst } = c;
		const side = ghost.x > center ? -1 : 1;
		const y = clamp(ghost.y - 30 + Math.sin(clock * 2.1) * 45, ...BIP.y);
		moveTo(inst, clamp(ghost.x + side * BIP.keep, center - HALF, center + HALF), y, BIP.speed * (c.state === "windup" ? 0.3 : 1) * dt);
		if (c.timer > 0 || !isAlive())
			return;
		if (c.state === "idle") {
			pose(c, "Act");
			c.state = "windup";
			c.timer = BIP.windup;
			return;
		}
		fireAt(runtime, "Plasma", { x: inst.x + BIP.gun.x * Math.sign(inst.width), y: inst.y + BIP.gun.y }, ghost);
		sound("laser", vary(1.1));
		pose(c, "");
		c.state = "idle";
		c.timer = random(...BIP.gap);
	},

	bup(runtime, c, ghost, dt) {
		const { inst } = c;
		if (c.state === "jump") {
			const k = clamp(1 - c.timer / BUP.jump);
			inst.setPosition(c.from + (c.to - c.from) * k, BUP.y - c.height * 4 * k * (1 - k));
			if (c.timer <= 0) {
				inst.y = BUP.y;
				pose(c, "");
				c.state = "idle";
				c.timer = random(...BUP.rest);
			}
			return;
		}
		inst.y = Math.min(BUP.y, inst.y + 300 * dt);
		if (c.timer > 0 || !isAlive())
			return;
		if (c.state === "idle") {
			pose(c, "Act");
			c.state = "windup";
			c.timer = BUP.windup;
			sound("woo", 1.8);
			return;
		}
		// Вершина прыжка приходится на призрака
		c.from = inst.x;
		c.to = clamp(inst.x + clamp((ghost.x - inst.x) * 2, -BUP.reach, BUP.reach), center - HALF - 40, center + CAPTIVE.x - CAPTIVE.width);
		c.height = clamp(BUP.y - ghost.y, ...BUP.height);
		c.state = "jump";
		c.timer = BUP.jump;
		sound("pop", 0.5);
	}
};

// Луч один раз за выстрел ранит тарелку, а потом каждого из экипажа
export function hitInvaders(runtime, from, to, shot) {
	if (state === "crew") {
		for (const c of crew) {
			if (c.state === "sad" || c.lastShot === shot || distanceToSegment(c.inst, from, to) > CREW_BEAM)
				continue;
			c.lastShot = shot;
			c.flash = 0.18;
			sound("bosshit", vary(1.5));
			burst(runtime, c.inst.x, c.inst.y, 8);
			if (--c.hits === 0)
				giveUp(runtime, c);
		}
		return;
	}
	if (!isShip() || shot === lastShot || !HULL.some(dx => distanceToSegment({ x: ship.x + dx, y: ship.y + 12 }, from, to) < HULL_RADIUS))
		return;
	lastShot = shot;
	flash = 0.18;
	health--;
	sound("bosshit", vary());
	burst(runtime, ship.x, ship.y, 10);
	if (health > 0)
		return;
	tractor.isVisible = false;
	clearShots(runtime);
	ship.setAnimation("Empty");
	crashFrom = { x: ship.x, y: ship.y };
	enter("crash", CRASH.time);
	sound("bossdie", 1.3);
}

function giveUp(runtime, c) {
	c.state = "sad";
	pose(c, "Sad");
	c.inst.colorRgb = [1, 1, 1];
	sound("death", 1.4);
	if (crew.some(q => q.state !== "sad")) {
		dropSnack(runtime, c.inst.x, c.inst.y, center - 40);
		return;
	}
	state = "dead";
	hush();
	clearShots(runtime);
	clearSnacks();
	retreatAliens();
	music("");
	sound("bossdie");
}
