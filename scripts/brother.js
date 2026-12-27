// Начало завода: призрак дарит братишке подарок, прилетают инопланетяне. Им нужен только подарок,
// но братишка держится за него, и забирают обоих. После гибели сцена не повторяется, Enter или пробел пропускает

import { face, freeze, release, isAfterDeath } from "./ghost.js";
import { delayBeam } from "./beam.js";
import { sound, music } from "./audio.js";
import { say, sayAt, hush } from "./speech.js";
import { createMenuInput } from "./menuinput.js";
import { clamp } from "./geometry.js";

const START = { x: 340, y: 340 };
const HOVER = { x: 505, y: 175 };            // где зависает тарелка, над братишкой
const AWAY = { x: 1000, y: -120 };
const HAND = { x: 40, y: 6 };                // подарок в лапках призрака
const HATCH_Y = 46;                          // люк тарелки ниже её центра
const BEAM_OPACITY = 0.7;
const HINT = "Enter — пропустить";

// Сцена по шагам: [имя, секунд, кто говорит, реплика]
const STEPS = [
	["greet", 2.8, "ghost", "Братишка, с днём рождения! Это тебе!"],
	["give", 0.7],
	["joy", 2.4, "kid", "Ого, какой большой! Спасибо, братик!"],
	["arrive", 1.7],
	["spot", 2.6, "ufo", "Пи-бип! Вот он, тот самый подарок! Забираем!"],
	["pull", 1],
	["fight", 2.4, "kid", "Не отдам! Это мой подарок!"],
	["both", 2.6, "ufo", "Бип... Не отпускает. Берём вместе с малышом!"],
	["lift", 1.5],
	["away", 1.5],
	["vow", 2.7, "ghost", "Братик! Держись, я тебя спасу!"],
	["plan", 3, "ghost", "Нужна ракета! На заводе есть все детали. Вперёд!"]
];
const SKIP_KEYS = { skip: ["Enter", "Space"] };

let runtime, kid, ufo, beam, gift, spot, kidSize, giftSize, readKeys;
let step = 0;
let time = 0;
let clock = 0;
let active = false;

export function startBrother(rt) {
	runtime = rt;
	const first = name => runtime.objects[name].getFirstInstance();
	kid = first("Family");
	beam = first("UfoBeam");
	gift = first("Present");
	ufo = runtime.objects.Ufo.getAllInstances().find(q => q.hasTags("scene"));
	beam.isVisible = gift.isVisible = ufo.isVisible = false;
	active = !isAfterDeath();
	kid.isVisible = active;
	if (!active)
		return;

	const ghost = first("Ghost");
	spot = { x: kid.x, y: kid.y };
	kidSize = kid.height;
	giftSize = gift.width;
	face(kid, -1);
	freeze(ghost);
	ghost.setPosition(START.x, START.y);
	gift.isVisible = true;
	step = time = clock = 0;
	readKeys = createMenuInput(SKIP_KEYS);
}

// Возвращает true, пока идёт сцена
export function updateBrother(ghost, dt) {
	if (!active)
		return false;
	time += dt;
	clock += dt;
	if (readKeys(runtime).skip) {
		finish(ghost);
		return false;
	}
	if (time >= STEPS[step][1]) {
		step++;
		time = 0;
		if (step === STEPS.length) {
			finish(ghost);
			return false;
		}
		begin(STEPS[step][0]);
	}

	const [name, length, who, line] = STEPS[step];
	ghost.setPosition(START.x, START.y + Math.sin(clock * 2.4) * 5);
	play(ghost, name, time / length);
	if (who === "ghost")
		say(runtime, ghost, line, ghost, HINT);
	else if (who === "kid")
		say(runtime, kid, line, ghost, HINT);
	else if (who === "ufo")
		sayAt(ufo, line, ufo.x + 180, ufo.y + 120, HINT, -1);
	return true;
}

function begin(name) {
	hush();
	switch (name) {
	case "give":
		sound("throw", 1.3);
		break;
	case "joy":
		sound("heal");
		break;
	case "arrive":
		ufo.isVisible = true;
		music("boss");
		sound("ufo");
		break;
	case "pull":
		beam.isVisible = true;
		sound("trap", 1.3);
		break;
	case "lift":
		sound("ufo", 1.2);
		break;
	case "away":
		beam.isVisible = kid.isVisible = gift.isVisible = false;
		ufo.setAnimation("Kid");
		sound("ufo", 0.8);
		break;
	case "vow":
		ufo.isVisible = false;
		music("factory");
		break;
	}
}

const isBefore = name => step < STEPS.findIndex(s => s[0] === name);

function play(ghost, name, k) {
	const held = { x: spot.x - 44, y: spot.y + 14 };                        // подарок рядом с братишкой
	const float = Math.sin(clock * 3) * 5;
	if (!isBefore("arrive") && !isBefore("spot"))
		ufo.setPosition(HOVER.x, HOVER.y + float);

	switch (name) {
	case "greet":
		gift.setPosition(ghost.x + HAND.x, ghost.y + HAND.y);
		break;

	case "give": {
		const from = { x: ghost.x + HAND.x, y: ghost.y + HAND.y };
		gift.setPosition(from.x + (held.x - from.x) * k, from.y + (held.y - from.y) * k - Math.sin(k * Math.PI) * 60);
		break;
	}

	case "joy":
		kid.y = spot.y - Math.abs(Math.sin(clock * 7)) * 14;
		break;

	case "arrive": {
		kid.y = spot.y;
		const ease = 1 - (1 - k) ** 3;
		ufo.setPosition(AWAY.x + (HOVER.x - AWAY.x) * ease, AWAY.y + (HOVER.y - AWAY.y) * ease + Math.sin(k * 14) * 10);
		break;
	}

	case "pull":
		// Подарок отрывается от земли, братишка хватается за него
		lightUp(Math.min(1, k * 3));
		gift.setPosition(held.x + (HOVER.x - held.x) * k, held.y - 85 * k);
		if (k > 0.5)
			kid.setPosition(spot.x, spot.y - 40 * (k - 0.5) * 2);
		break;

	case "fight":
	case "both":
		lightUp(1);
		hang(gift.y + 45, 1);
		gift.setPosition(HOVER.x + Math.sin(clock * 9) * 9, spot.y + 14 - 85 + Math.sin(clock * 5) * 6);
		break;

	case "lift": {
		lightUp(1);
		const from = spot.y - 71;
		const pull = k * k;
		gift.setPosition(HOVER.x, from + (HOVER.y + HATCH_Y - from) * pull);
		gift.setSize(giftSize * (1 - 0.7 * pull), giftSize * (1 - 0.7 * pull));
		hang(gift.y + 45 * (1 - pull), 1 - 0.75 * pull);
		kid.angle = Math.sin(k * 20) * 0.4;
		break;
	}

	case "away":
		ufo.setPosition(HOVER.x + (AWAY.x - HOVER.x) * k * k, HOVER.y + (AWAY.y - HOVER.y) * k * k);
		ghost.x += Math.sin(k * Math.PI) * 60;                              // бросается вдогонку
		break;
	}
}

function hang(y, scale) {
	kid.setPosition(gift.x + 4, y);
	kid.setSize(-kidSize * scale, kidSize * scale);
}

function lightUp(k) {
	beam.setPosition(ufo.x, ufo.y + HATCH_Y);
	beam.opacity = BEAM_OPACITY * clamp(k);
}

function finish(ghost) {
	active = false;
	hush();
	kid.isVisible = gift.isVisible = ufo.isVisible = beam.isVisible = false;
	ghost.setPosition(START.x, START.y);
	face(ghost, 1);
	release(ghost);
	delayBeam();
	music("factory");
}
