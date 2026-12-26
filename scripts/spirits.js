// Злые духи животных. Начальная позиция Spirit в редакторе — его укрытие за деревом.
// hide (спрятан) -> peek (выглядывает) -> hunt (летит к призраку) -> home (возвращается) -> hide
// vapor: испаряется от луча
// Духи с тегами flier и walker не прячутся: patrol, стерегут небо или поле и встают на пути призрака
// fly: ворона из crows.js, пролетает насквозь

import { face } from "./ghost.js";
import { sound, vary } from "./audio.js";

const PEEK_OFFSET = 66;     // насколько высовывается из-за дерева
const PEEK_SPEED = 90;
const HUNT_SPEED = 130;     // медленнее призрака (260)
const HOME_SPEED = 130;
const TURN_RATE = 2.5;      // плавность поворота в погоне
const NOTICE_RADIUS = 450;  // ближе этого дух выходит из укрытия
const NOTICE_CHANCE = 0.8;
const AMBUSH_RADIUS = 430;  // первый раз выскакивает навстречу, не дожидаясь своего времени
const LEAD_TIME = 0.5;      // целится туда, где призрак будет через это время
const GUARD_RADIUS = 430;   // ближе этого патруль перекрывает путь
const GUARD_SPEED = 120;
const SKY_ZONE = [48, 270];     // высоты, которые стерегут воздушный и наземный патрули
const GROUND_ZONE = [230, 425];
const TOUCH_RADIUS = 54;
const CROW_TOUCH_RADIUS = 44;
const VAPOR_TIME = 0.7;
const LEASH_RADIUS = 550;   // дальше этого от дерева не гонится

const random = (min, max) => min + Math.random() * (max - min);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

let spirits = [];

export function setupSpirits(runtime) {
	spirits = runtime.objects.Spirit.getAllInstances().map(inst => {
		const zone = inst.hasTags("flier") ? SKY_ZONE : inst.hasTags("walker") ? GROUND_ZONE : null;
		inst.opacity = zone ? 1 : 0;
		return {
			inst,
			zone,
			hasAmbushed: false,
			phase: random(0, 6),
			home: { x: inst.x, y: inst.y },
			state: zone ? "patrol" : "hide",
			timer: random(1, 4),
			side: 1,
			vx: 0,
			vy: 0
		};
	});
}

// Летит по прямой со скоростью vx и исчезает за экраном
export function addFlyer(inst, vx) {
	spirits.push({ inst, vx, state: "fly", timer: 0, phase: random(0, 6), home: { x: inst.x, y: inst.y } });
}

export function updateSpirits(ghost, dt) {
	for (const s of spirits) update(s, ghost, dt);
	spirits = spirits.filter(s => !s.isGone);
}

// Все духи прячутся и больше не выходят
export function retreatAll() {
	for (const s of spirits) {
		s.zone = null;
		s.isRetired = true;
		if (s.state === "hide")
			s.timer = Infinity;
		else if (s.state !== "vapor" && s.state !== "fly")
			enter(s, "home", 0);
	}
}

// Дух, который сейчас касается призрака
export function findAttacker(ghost) {
	const s = spirits.find(s => s.state !== "hide" && s.state !== "vapor" && distance(s.inst, ghost) < (s.state === "fly" ? CROW_TOUCH_RADIUS : TOUCH_RADIUS));
	return s && { inst: s.inst, retreat: () => s.state !== "fly" && enter(s, "home", 0) };
}

// Испаряет всех видимых духов вдоль отрезка a-b, возвращает их позиции
export function evaporateAlong(a, b, radius) {
	const hits = [];
	const lx = b.x - a.x, ly = b.y - a.y;
	const len2 = lx * lx + ly * ly || 1;
	for (const s of spirits) {
		if (s.state === "hide" || s.state === "vapor")
			continue;
		const t = Math.max(0, Math.min(1, ((s.inst.x - a.x) * lx + (s.inst.y - a.y) * ly) / len2));
		if (distance(s.inst, { x: a.x + lx * t, y: a.y + ly * t }) < radius) {
			enter(s, "vapor", VAPOR_TIME);
			sound("poof", vary());
			s.inst.colorRgb = [0.55, 1, 0.6];
			hits.push({ x: s.inst.x, y: s.inst.y });
		}
	}
	return hits;
}

function enter(s, state, timer) {
	s.state = state;
	s.timer = timer;
}

// Поворачивает к точке; вблизи не дёргается
function look(inst, x) {
	if (Math.abs(x - inst.x) > 2)
		face(inst, x - inst.x);
}

// Двигает духа к точке, возвращает true по прибытии
function moveTo(inst, x, y, step) {
	const d = Math.hypot(x - inst.x, y - inst.y);
	if (d <= step) {
		inst.setPosition(x, y);
		return true;
	}
	inst.setPosition(inst.x + (x - inst.x) / d * step, inst.y + (y - inst.y) / d * step);
	return false;
}

function update(s, ghost, dt) {
	const { inst, home } = s;

	if (s.state === "vapor") {
		s.timer -= dt;
		inst.y -= 70 * dt;
		inst.height += 90 * dt;
		inst.width *= 1 - 0.9 * dt;
		inst.opacity = Math.max(0, s.timer / VAPOR_TIME);
		if (s.timer <= 0) {
			inst.destroy();
			s.isGone = true;
		}
		return;
	}

	if (s.state === "fly") {
		s.phase += dt * 4;
		inst.setPosition(inst.x + s.vx * dt, home.y + Math.sin(s.phase) * 8);
		if (inst.x < ghost.x - 900) {
			inst.destroy();
			s.isGone = true;
		}
		return;
	}

	const targetOpacity = s.state === "hide" ? 0 : 1;
	inst.opacity += Math.max(-dt * 4, Math.min(dt * 4, targetOpacity - inst.opacity));

	switch (s.state) {
	case "hide":
		s.timer -= dt;
		if (!s.hasAmbushed && s.timer < Infinity && Math.abs(ghost.x - home.x) < AMBUSH_RADIUS)
			s.timer = 0;
		if (s.timer <= 0) {
			s.side = ghost.x < home.x ? -1 : 1;
			face(inst, s.side);
			enter(s, "peek", s.hasAmbushed ? random(0.9, 1.6) : random(0.1, 0.4));
			s.hasAmbushed = true;
		}
		break;

	case "peek":
		if (moveTo(inst, home.x + s.side * PEEK_OFFSET, home.y, PEEK_SPEED * dt)) {
			look(inst, ghost.x);
			s.timer -= dt;
			if (s.timer <= 0) {
				if (distance(ghost, home) < NOTICE_RADIUS && Math.random() < NOTICE_CHANCE) {
					s.vx = s.vy = 0;
					enter(s, "hunt", random(5, 8));
					sound("woo", vary());
				} else {
					enter(s, "home", 0);
				}
			}
		}
		break;

	case "hunt": {
		const move = ghost.behaviors["8Direction"];
		const aim = { x: ghost.x + move.vectorX * LEAD_TIME, y: ghost.y + move.vectorY * LEAD_TIME };
		const d = distance(aim, inst) || 1;
		const k = Math.min(1, TURN_RATE * dt);
		// У самого призрака останавливается, чтобы не дрожать на месте
		const speed = d > 8 ? HUNT_SPEED : 0;
		s.vx += ((aim.x - inst.x) / d * speed - s.vx) * k;
		s.vy += ((aim.y - inst.y) / d * speed - s.vy) * k;
		inst.setPosition(inst.x + s.vx * dt, inst.y + s.vy * dt);
		look(inst, ghost.x);
		s.timer -= dt;
		if (s.timer <= 0 || distance(inst, home) > LEASH_RADIUS)
			enter(s, "home", 0);
		break;
	}

	case "patrol": {
		s.phase += dt * 1.3;
		const isGuarding = Math.abs(ghost.x - inst.x) < GUARD_RADIUS;
		const x = home.x + Math.sin(s.phase * 0.6) * 70;
		const y = isGuarding ? Math.max(s.zone[0], Math.min(s.zone[1], ghost.y)) : home.y + Math.sin(s.phase) * (s.zone === SKY_ZONE ? 80 : 25);
		moveTo(inst, x, y, GUARD_SPEED * dt);
		look(inst, ghost.x);
		break;
	}

	case "home":
		look(inst, home.x);
		if (moveTo(inst, home.x, home.y, HOME_SPEED * dt))
			enter(s, s.zone ? "patrol" : "hide", s.isRetired ? Infinity : random(2, 5));
		break;
	}
}
