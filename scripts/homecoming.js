// Финал игры: инопланетяне сдаются, призрак освобождает братишку и возвращает подарок, вдвоём они садятся в ракету,
// игрок нажимает «домой», ракета летит к Земле и садится у дома, где все открывают подарок

import { face, freeze } from "./ghost.js";
import { sound, music } from "./audio.js";
import { say, sayAt, hush } from "./speech.js";
import { hideBeam } from "./beam.js";
import { burst } from "./sparks.js";
import { clearCheckpoint } from "./checkpoint.js";
import { resetTitle } from "./title.js";
import { forgetPickups } from "./pickups.js";
import { forgetGifts, stopTalking } from "./citizens.js";
import { arenaX, isDefeated } from "./invaders.js";
import { createMenuInput, isOver } from "./menuinput.js";
import { SEAT, NOZZLE, pose, puff, updateSmoke, scatterStars, streamStars, resize } from "./flight.js";
import { clamp, random } from "./geometry.js";

const NEXT_LAYOUT = "Layout 1";    // стартовый экран
const PAD = { x: -270, y: 252 };   // куда прилетает ракета, x от центра арены
const NEAR = { x: 215, y: 300 };   // призрак у капсулы
const KID_LINE = { x: 255, y: 185 };
const HOME_PAD = { x: -300, y: 252 };
const HOME = { ghost: [-150, 330], kid: [-62, 392], gift: [2, 402], house: [290, 436], Mom: [172, 384], Grandpa: [98, 396], guest: [-120, 120] };
const TREES = [[-405, 384], [-190, 380], [410, 384]];
const EMPTY_FRAME = 6;
const CREW_FRAME = 8;              // оба в иллюминаторе
const KEYS = { fire: ["KeyE", "Enter", "Space"] };
const HUD = ["Life", "CoinPlate", "CoinIcon", "CoinText", "PathBar", "PathFill", "PathGhost", "PathHome", "Toast"];
const HEARTS = { gap: 0.3, life: 1.8 };

// Сцена по шагам: [имя, секунд, кто говорит, реплика]
const STEPS = [
	["sorry", 2.6, "bup", "Бип... Сдаёмся! Ты сильнее."],
	["why", 3.2, "bip", "Просто нам никто никогда не дарил подарков..."],
	["free", 1.8],
	["hug", 3, "kid", "Братик! Я знал, что ты прилетишь за мной!"],
	["gift", 0.8],
	["thanks", 2.8, "ghost", "И подарок цел! Летим домой, там мама ждёт."],
	["invite", 3.2, "kid", "А вы приходите на праздник! Угощения хватит всем!"],
	["glad", 3, "bip", "Бип?! Правда?! Починим тарелку и прилетим!"],
	["call", 3],
	["board", 1.5],
	["ignite", Infinity],
	["launch", 3.8],
	["space", 7],
	["home", 3.6],
	["out", 1.2],
	["mom", 2.8, "mom", "Вы вернулись! Мои смелые малыши!"],
	["grandpa", 2.8, "grandpa", "Ну что, внучок, открывай подарок!"],
	["open", 1.4],
	["toy", 3, "kid", "Плюшевый призрак! Совсем как ты, братик!"],
	["guests", 3.4, "ufo", "Бип-бип! Мы не опоздали на праздник?"],
	["wish", 3, "ghost", "С днём рождения, братишка!"]
];

let runtime, center, actors, rocket, jet, capsule, gift, homeKid, homeGift, toy, stars, earth, moon, space, button, label, title, note, dim;
let step, time, clock, from, kidFrom, sizes, readKeys, isPressed, nextHeart;
let hearts = [];
let active = false;

export const isLeaving = () => active;

const all = name => runtime.objects[name].getAllInstances();
const tagged = (name, tag) => all(name).find(q => q.hasTags(tag));
const current = () => STEPS[step]?.[0] ?? "end";
const isPast = name => step > STEPS.findIndex(s => s[0] === name);

export function setupHomecoming(rt) {
	runtime = rt;
	center = arenaX();
	[button, label, title, note, dim] = ["Ignite", "KeyLabel", "EndTitle", "EndText", "Dim"].map(name => all(name)[0]);
	button.isVisible = label.isVisible = false;
	title.opacity = note.opacity = dim.opacity = 0;
	active = false;
	hearts = [];
	toy = null;
}

export function checkHomecoming(ghost) {
	if (active || !isDefeated())
		return;
	active = true;
	actors = { ghost, kid: tagged("Family", "arena"), bip: tagged("Invader", "bip"), bup: tagged("Invader", "bup"), ufo: tagged("Ufo", "guest") };
	rocket = tagged("Rocket", "flight");
	jet = tagged("Flame", "flight");
	capsule = all("Capsule")[0];
	gift = tagged("Present", "arena");
	homeKid = all("Family").find(q => q.hasTags("home") && q.animationName === "Kid");
	homeGift = tagged("Present", "home");
	[earth, moon] = ["earth", "moon"].map(tag => tagged("Planet", tag));
	space = tagged("Space", "flight");
	stars = all("Star");
	sizes = { ghost: Math.abs(ghost.width), kid: Math.abs(actors.kid.width), gift: gift.width };
	step = -1;
	clock = nextHeart = 0;
	stopTalking();
	hideBeam();
	freeze(ghost);
	music("space");
	nextStep();
}

function nextStep() {
	step++;
	time = 0;
	const { ghost, kid } = actors;
	from = { x: ghost.x, y: ghost.y };
	kidFrom = { x: kid.x, y: kid.y };
	hush();
	BEGIN[current()]?.(ghost, kid);
}

// Что происходит в начале шага
const BEGIN = {
	hug() {
		capsule.isVisible = false;
		sound("glass");
		sound("home");
		burst(runtime, capsule.x, capsule.y, 30);
	},
	gift: () => sound("throw", 1.3),
	thanks: () => sound("part"),
	glad() {
		sound("heal");
		for (const name of ["bip", "bup"]) actors[name].setAnimation(name === "bip" ? "Bip" : "Bup");
	},
	call() {
		rocket.isVisible = jet.isVisible = true;
		rocket.animationFrame = EMPTY_FRAME;
		tagged("Rocket", "pad").isVisible = false;
		sound("launch", 1.2);
	},
	board() {
		jet.isVisible = false;
	},
	ignite(ghost, kid) {
		ghost.isVisible = kid.isVisible = gift.isVisible = false;
		rocket.animationFrame = CREW_FRAME;
		button.isVisible = label.isVisible = true;
		readKeys = createMenuInput(KEYS);
		isPressed = false;
		sound("pop", 0.8);
	},
	launch() {
		button.isVisible = label.isVisible = false;
		jet.isVisible = true;
		sound("button");
		sound("launch");
	},
	space() {
		for (const type of HUD)
			for (const inst of all(type)) inst.isVisible = false;
		earth.isVisible = moon.isVisible = true;
		scatterStars(stars, center);
	},
	home() {
		for (const inst of [earth, moon, space, ...stars]) inst.isVisible = false;
		furnish();
		music("forest");
		sound("launch", 1.2);
	},
	out(ghost) {
		jet.isVisible = false;
		rocket.animationFrame = EMPTY_FRAME;
		ghost.isVisible = homeKid.isVisible = homeGift.isVisible = true;
		actors.kid = homeKid;
		sound("pop", 1.2);
	},
	mom: () => sound("home"),
	toy() {
		homeGift.isVisible = false;
		toy = runtime.objects.Pet.createInstance("Flight", homeGift.x, homeGift.y);
		toy.isVisible = true;
		sound("jackpot");
		burst(runtime, homeGift.x, homeGift.y, 40);
	},
	guests() {
		actors.ufo.isVisible = true;
		sound("ufo");
	},
	wish: () => sound("start")
};

// Двор у дома: небо, холмы, поле, дом и семья
function furnish() {
	for (const [name, y] of [["Sky", 240], ["Hills", 240], ["Field", 240]]) place(tagged(name, "home"), 0, y);
	all("Tree").filter(q => q.hasTags("home")).forEach((tree, i) => place(tree, ...TREES[i]));
	place(tagged("House", "home"), ...HOME.house);
	for (const inst of all("Family").filter(q => q.hasTags("home") && q !== homeKid)) {
		place(inst, ...HOME[inst.animationName]);
		face(inst, -1);
		actors[inst.animationName.toLowerCase()] = inst;
	}
}

function place(inst, x, y) {
	inst.setPosition(center + x, y);
	inst.isVisible = true;
}

export function updateHomecoming(ghost, dt) {
	time += dt;
	clock += dt;
	if (step < STEPS.length && time >= STEPS[step][1])
		nextStep();
	const [name, length, who, line] = STEPS[step] ?? ["end", Infinity];
	idle(ghost, dt);
	SCENES[name]?.(ghost, clamp(time / length), dt);
	if (who === "ufo")
		sayAt(actors.ufo, line, center - 60, actors.ufo.y + 125, "", -1);
	else if (who === "kid" && !isPast("board"))
		sayAt(actors.kid, line, center + KID_LINE.x, KID_LINE.y);      // у края экрана обычное облачко обрезалось бы
	else if (who)
		say(runtime, actors[who], line, ghost);
	updateSmoke(dt);
	updateHearts(dt);
}

// Кто чем занят между репликами
function idle(ghost, dt) {
	const { kid, bip, bup } = actors;
	if (!isPast("board")) {
		for (const [inst, x] of [[bip, -60], [bup, 45]]) {
			const isGlad = isPast("invite");
			inst.x += clamp(center + x - inst.x, -120 * dt, 120 * dt);
			inst.y += ((isGlad ? 346 - Math.abs(Math.sin(clock * 6 + x)) * 26 : 356) - inst.y) * Math.min(1, dt * 12);
			face(inst, 1);
		}
	}
	if (!isPast("call") && current() !== "free") {
		if (isPast("free")) {
			kid.y = 352 - Math.abs(Math.sin(clock * 5)) * 14;
			ghost.setPosition(center + NEAR.x, NEAR.y + Math.sin(clock * 2.4) * 5);
			face(ghost, current() === "call" ? -1 : 1);
			face(kid, -1);
		} else {
			// Подлетает поближе к сдавшимся
			const k = 1 - Math.exp(-2.5 * dt);
			ghost.setPosition(ghost.x + (center - 200 - ghost.x) * k, ghost.y + (300 - ghost.y) * k);
			face(ghost, 1);
		}
		if (isPast("gift"))
			gift.setPosition(kid.x - 46, kid.y + 14);
	}
	if (isPast("out")) {
		ghost.setPosition(center + HOME.ghost[0], HOME.ghost[1] + Math.sin(clock * 2.4) * 5);
		const hop = isPast("open") ? 18 : 5;
		homeKid.setPosition(center + HOME.kid[0], HOME.kid[1] - Math.abs(Math.sin(clock * 5)) * hop);
		face(ghost, 1);
		face(homeKid, 1);
		if (toy)
			toy.setPosition(homeKid.x + 58, homeKid.y - 6 + Math.sin(clock * 5) * 4);
	}
	if (isPast("toy") && current() !== "guests")
		hoverGuest();
}

function hoverGuest() {
	actors.ufo.setPosition(center + HOME.guest[0] + Math.sin(clock) * 14, HOME.guest[1] + Math.sin(clock * 2.2) * 8);
}

const SCENES = {
	free(ghost, k) {
		const q = k * k * (3 - 2 * k);
		ghost.setPosition(from.x + (center + NEAR.x - from.x) * q, from.y + (NEAR.y - from.y) * q - Math.sin(q * Math.PI) * 90);
		if (k > 0.6)
			capsule.x += Math.sin(clock * 60) * 1.5;
	},

	gift(ghost, k) {
		const { kid } = actors;
		const start = center + 262;
		gift.setPosition(start + (kid.x - 46 - start) * k, 386 + (kid.y + 14 - 386) * k - Math.sin(k * Math.PI) * 70);
	},

	call(ghost, k) {
		const down = 1 - (1 - k) ** 2;
		pose(rocket, jet, center + PAD.x, -190 + (PAD.y + 190) * down, Math.sin(clock * 2.4) * 0.07 * (1 - k));
		if (k > 0.55)
			puff(rocket.x, 398, 0.06, "Flight");
		say(runtime, ghost, "Ракета, ко мне!", ghost);
	},

	board(ghost, k) {
		const x = center + PAD.x, y = PAD.y + SEAT;
		const hop = (inst, start, t, size) => {
			inst.setPosition(start.x + (x - start.x) * t, start.y + (y - start.y) * t - Math.sin(t * Math.PI) * 80);
			resize(inst, size * (1 - 0.75 * t));
		};
		hop(actors.kid, kidFrom, clamp(k * 1.25), sizes.kid);
		hop(gift, { x: kidFrom.x - 46, y: kidFrom.y + 14 }, clamp(k * 1.25), sizes.gift);
		hop(ghost, from, clamp(k * 1.25 - 0.25), sizes.ghost);
		face(ghost, -1);
	},

	ignite() {
		// Ждёт игрока: клавиша или щелчок по кнопке
		const { fire: press, pointer } = readKeys(runtime);
		button.animationFrame = Math.floor(clock * 3) % 2;
		label.y = button.y - 4 + button.animationFrame * 4;
		isPressed ||= press || pointer.isClick && isOver(button, pointer);
		if (isPressed)
			time = Infinity;
	},

	launch(ghost, k) {
		const rise = 52 * Math.max(0, time - 0.7) ** 2;
		pose(rocket, jet, center + PAD.x + Math.sin(clock * 55) * 2.5, PAD.y - rise);
		if (rise < 420)
			puff(rocket.x, Math.min(395, rocket.y + NOZZLE + 70), 0.04, "Flight");
		space.isVisible = true;
		space.setPosition(center, 240);
		space.opacity = clamp((k - 0.75) / 0.22);
	},

	space(ghost, k, dt) {
		streamStars(stars, center, dt);
		moon.setPosition(center - 200, 480 + k * 330);
		earth.setPosition(center + 170, -220 + k * 330);
		const enter = 1 - (1 - clamp(k * 5)) ** 3;
		pose(rocket, jet, center - 50 + Math.sin(clock * 1.3) * 26, 660 - enter * 390 + Math.sin(clock * 1.9) * 12, 0.1 + Math.sin(clock * 1.3 + 0.6) * 0.1);
		if (k > 0.2 && k < 0.55)
			sayAt(rocket, "Смотри, наша Земля! Какая красивая!", center - 225, 90);
		else if (k > 0.6 && k < 0.92)
			sayAt(rocket, "Скоро будем дома, братишка.", center - 225, 90);
		else
			hush();
		dim.opacity = clamp((k - 0.93) / 0.07);
	},

	home(ghost, k) {
		dim.opacity = clamp(1 - time * 1.6);
		const down = 1 - (1 - k) ** 2;
		pose(rocket, jet, center + HOME_PAD.x, -190 + (HOME_PAD.y + 190) * down, Math.sin(clock * 2.4) * 0.07 * (1 - k));
		if (k > 0.55)
			puff(rocket.x, 398, 0.06, "Flight");
	},

	out(ghost, k) {
		const start = { x: center + HOME_PAD.x, y: HOME_PAD.y + SEAT };
		const q = 1 - (1 - k) ** 2;
		const jump = (inst, [x, y], size) => {
			inst.setPosition(start.x + (center + x - start.x) * q, start.y + (y - start.y) * q - Math.sin(q * Math.PI) * 60);
			resize(inst, size * (0.25 + 0.75 * q));
		};
		jump(ghost, HOME.ghost, sizes.ghost);
		jump(homeKid, HOME.kid, sizes.kid);
		jump(homeGift, HOME.gift, sizes.gift);
	},

	open(ghost, k) {
		// Коробка дрожит всё сильнее
		homeGift.angle = Math.sin(clock * 34) * 0.22 * k;
		resize(homeGift, sizes.gift * (1 + 0.25 * k));
	},

	guests(ghost, k) {
		const q = 1 - (1 - clamp(k * 2.4)) ** 3;
		actors.ufo.setPosition(center + 620 + (HOME.guest[0] + Math.sin(clock) * 14 - 620) * q, HOME.guest[1] + Math.sin(clock * 2.2) * 8);
	},

	end(ghost) {
		title.text = "С днём рождения!";
		note.text = "Братишка дома, подарок тоже. Конец!\nEnter — на стартовый экран";
		dim.opacity = clamp(time * 0.5, 0, 0.55);
		title.opacity = clamp(time - 0.6);
		note.opacity = clamp(time - 1.4);
		if (time > 1.6 && runtime.keyboard.isKeyDown("Enter")) {
			active = false;
			clearCheckpoint();
			forgetPickups(runtime);
			forgetGifts();
			resetTitle();
			runtime.goToLayout(NEXT_LAYOUT);
		}
	}
};

function updateHearts(dt) {
	nextHeart -= dt;
	const isHappy = ["hug", "thanks", "glad", "mom", "toy", "guests", "wish", "end"].includes(current());
	if (isHappy && nextHeart <= 0) {
		nextHeart = HEARTS.gap;
		const { kid, ghost } = actors;
		const at = Math.random() < 0.5 ? kid : ghost;
		const inst = runtime.objects.Heart.createInstance("Layer 0", at.x + random(-35, 35), at.y - 30);
		inst.isVisible = true;
		hearts.push({ inst, life: HEARTS.life, phase: random(0, 6) });
	}
	hearts = hearts.filter(h => {
		h.life -= dt;
		h.inst.setPosition(h.inst.x + Math.sin(h.life * 5 + h.phase) * 25 * dt, h.inst.y - 45 * dt);
		h.inst.opacity = clamp(h.life);
		if (h.life > 0)
			return true;
		h.inst.destroy();
		return false;
	});
}

// Тряска камеры на взлёте
export function shakeLaunch() {
	if (current() !== "launch")
		return;
	const power = 5 * clamp(1.4 - time / 3);
	runtime.layout.scrollTo(center + random(-power, power), runtime.layout.height / 2);
}
