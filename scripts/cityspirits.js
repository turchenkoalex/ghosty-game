// Городские духи: прозрачные голубоватые люди, кидаются мусором. Начальная позиция CitySpirit — его дом (стена здания).
// hide (внутри дома) -> appear (проступает из стены) -> fight (держится в стороне и бросает) -> home -> hide
// Духи с тегами flier и walker не прячутся: patrol, встают на пути призрака и тоже бросают
// vapor: испаряется от луча

import { face } from "./ghost.js";
import { sound, vary } from "./audio.js";
import { throwAt } from "./trash.js";
import { random, clamp, distance, distanceToSegment, pick } from "./geometry.js";

const OPACITY = 0.82;              // духи прозрачные
const AMBUSH_RADIUS = 440;         // ближе этого дух выходит из стены
const APPEAR_TIME = 0.45;
const KEEP_DISTANCE = 230;         // держится от призрака на таком расстоянии
const FIGHT_SPEED = 115;           // медленнее призрака (260)
const FIGHT_ZONE = [70, 330];
const HOME_SPEED = 150;
const LEASH_RADIUS = 620;          // дальше этого от призрака возвращается домой
const FIRST_THROW = [0.2, 0.6];
const THROW_GAP = [1.7, 2.6];
const PATROL_THROW_GAP = [2.4, 3.6];
const WINDUP_TIME = 0.45;          // замах: руки вверх, пора уворачиваться
const FOLLOW_THROUGH = 0.2;
const MAX_WINDUPS = 2;             // сколько духов замахиваются одновременно
const HAND_Y = -40;
const GUARD_RADIUS = 430;
const GUARD_SPEED = 115;
const SKY_ZONE = [48, 270];        // высоты, которые стерегут воздушный и наземный патрули
const GROUND_ZONE = [230, 400];
const TOUCH_RADIUS = 52;
const VAPOR_TIME = 0.7;
const AMMO = { Clerk: ["Paper", "Can"], Granny: ["Can", "Fish"], Builder: ["Bag", "Bottle"], Cook: ["Fish", "Banana"], Punk: ["Bottle", "Can"] };

let spirits = [];

function add(inst, state, zone = null) {
	const kind = inst.animationName.replace("Throw", "");
	inst.opacity = zone ? OPACITY : 0;
	spirits.push({ inst, kind, zone, state, home: { x: inst.x, y: inst.y }, timer: APPEAR_TIME, throwIn: random(...FIRST_THROW), windup: 0, side: 1, phase: random(0, 6) });
}

export function setupCitySpirits(runtime) {
	spirits = [];
	for (const inst of runtime.objects.CitySpirit.getAllInstances()) {
		const zone = inst.hasTags("flier") ? SKY_ZONE : inst.hasTags("walker") ? GROUND_ZONE : null;
		add(inst, zone ? "patrol" : "hide", zone);
	}
}

// Мэр зовёт охрану
export function summon(runtime, x, y) {
	const inst = runtime.objects.CitySpirit.createInstance("Boss", x, y);
	inst.setAnimation(pick(Object.keys(AMMO)));
	add(inst, "appear");
}

export function updateCitySpirits(runtime, ghost, dt) {
	for (const s of spirits) update(runtime, s, ghost, dt);
	spirits = spirits.filter(s => !s.isGone);
}

// Все духи уходят в стены и больше не появляются
export function retreatAll() {
	for (const s of spirits) {
		s.isRetired = true;
		if (s.state !== "vapor")
			goHome(s);
	}
}

const isHarmless = s => s.state === "hide" || s.state === "vapor" || s.inst.opacity < 0.4;

export function findAttacker(ghost) {
	const s = spirits.find(s => !isHarmless(s) && distance(s.inst, ghost) < TOUCH_RADIUS);
	return s && { inst: s.inst, retreat: () => goHome(s) };
}

// Испаряет всех видимых духов вдоль отрезка a-b, возвращает их позиции
export function evaporateAlong(a, b, radius) {
	const hits = spirits.filter(s => !isHarmless(s) && distanceToSegment(s.inst, a, b) < radius);
	for (const s of hits) {
		s.state = "vapor";
		s.timer = VAPOR_TIME;
		s.inst.colorRgb = [0.55, 1, 0.6];
		sound("poof", vary());
	}
	return hits.map(s => ({ x: s.inst.x, y: s.inst.y }));
}

function goHome(s) {
	if (s.windup > 0)
		s.inst.setAnimation(s.kind);
	s.windup = 0;
	s.state = "home";
}

function moveTo(inst, x, y, step) {
	const d = Math.hypot(x - inst.x, y - inst.y);
	const k = d <= step ? 1 : step / d;
	inst.setPosition(inst.x + (x - inst.x) * k, inst.y + (y - inst.y) * k);
	return k === 1;
}

function update(runtime, s, ghost, dt) {
	const { inst, home } = s;
	s.phase += dt;

	switch (s.state) {
	case "vapor":
		s.timer -= dt;
		inst.y -= 70 * dt;
		inst.height += 90 * dt;
		inst.width *= 1 - 0.9 * dt;
		inst.opacity = Math.max(0, s.timer / VAPOR_TIME) * OPACITY;
		if (s.timer <= 0) {
			inst.destroy();
			s.isGone = true;
		}
		return;

	case "hide":
		inst.opacity = Math.max(0, inst.opacity - dt * 3);
		if (!s.isRetired && Math.abs(ghost.x - home.x) < AMBUSH_RADIUS) {
			s.state = "appear";
			s.timer = APPEAR_TIME;
			sound("woo", vary(1.15));
		}
		return;

	case "appear":
		s.timer -= dt;
		inst.opacity = OPACITY * clamp(1 - s.timer / APPEAR_TIME);
		face(inst, ghost.x - inst.x);
		if (s.timer <= 0) {
			s.state = "fight";
			s.side = Math.sign(inst.x - ghost.x) || 1;
			s.throwIn = random(...FIRST_THROW);
		}
		return;

	case "home":
		inst.opacity = Math.min(OPACITY, inst.opacity + dt * 3);
		if (Math.abs(home.x - inst.x) > 2)
			face(inst, home.x - inst.x);
		if (moveTo(inst, home.x, home.y, HOME_SPEED * dt))
			s.state = s.zone && !s.isRetired ? "patrol" : "hide";
		return;

	case "fight":
		if (Math.abs(ghost.x - inst.x) > LEASH_RADIUS) {
			goHome(s);
			return;
		}
		moveTo(inst, ghost.x + s.side * KEEP_DISTANCE, clamp(ghost.y - 50 + Math.sin(s.phase * 1.7) * 45, ...FIGHT_ZONE), FIGHT_SPEED * dt);
		break;

	case "patrol": {
		const isGuarding = Math.abs(ghost.x - inst.x) < GUARD_RADIUS;
		const y = isGuarding ? clamp(ghost.y, ...s.zone) : home.y + Math.sin(s.phase * 1.3) * (s.zone === SKY_ZONE ? 70 : 25);
		moveTo(inst, home.x + Math.sin(s.phase * 0.8) * 70, y, GUARD_SPEED * dt);
		if (!isGuarding && s.windup === 0)
			return;
		break;
	}
	}

	face(inst, ghost.x - inst.x);
	updateThrow(runtime, s, ghost, dt);
}

function updateThrow(runtime, s, ghost, dt) {
	s.throwIn -= dt;
	if (s.windup === 0) {
		if (s.throwIn <= 0 && spirits.filter(o => o.windup > 0).length < MAX_WINDUPS) {
			s.windup = WINDUP_TIME + FOLLOW_THROUGH;
			s.hasThrown = false;
			s.inst.setAnimation(s.kind + "Throw");
		}
		return;
	}

	s.windup = Math.max(0, s.windup - dt);
	if (!s.hasThrown && s.windup <= FOLLOW_THROUGH) {
		s.hasThrown = true;
		throwAt(runtime, { x: s.inst.x, y: s.inst.y + HAND_Y }, ghost, pick(AMMO[s.kind]));
	}
	if (s.windup === 0) {
		s.inst.setAnimation(s.kind);
		s.throwIn = random(...(s.zone ? PATROL_THROW_GAP : THROW_GAP));
	}
}
