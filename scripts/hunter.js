// Финал города: приходит охотник за привидениями, ставит ловушку и засасывает призрака пылесосом.
// Отсюда начнётся третий уровень, побег от охотника. Когда он появится, менять NEXT_LAYOUT и текст EndText в генераторе

import { face, freeze, isAlive } from "./ghost.js";
import { sound, music, ambience } from "./audio.js";
import { say, hush } from "./speech.js";
import { hideBeam } from "./beam.js";
import { stopTalking, forgetGifts } from "./citizens.js";
import { clearCheckpoint } from "./checkpoint.js";
import { resetTitle } from "./title.js";
import { arenaX, isDefeated } from "./mayor.js";
import { clamp } from "./geometry.js";

const NEXT_LAYOUT = "Layout 1";     // там стартовый экран с выбором уровня
const START_DELAY = 0.8;           // от победы до начала сцены
const GHOST_SPOT = { x: -150, y: 250 };     // от центра арены
const HUNTER_X = 230;
const HUNTER_Y = 348;
const OFFSCREEN_X = 540;
const NOZZLE = { x: 78, y: 22 };   // раструб относительно центра охотника
const TRAP_Y = 414;

// Сцена по шагам: [имя, секунд]
const STEPS = [["joy", 2.4], ["arrive", 2.6], ["threat", 3], ["throw", 0.7], ["trapped", 2.4], ["suck", 2.6], ["caught", 2.8], ["leave", 2.6]];

let hunter, trap, light, wind, center, ghostSize, trapFrom;
let delay, step, time, active;

export const isCaught = () => active;

export function setupHunter(runtime) {
	[hunter, trap, light, wind] = ["Hunter", "Trap", "TrapLight", "Suction"].map(name => runtime.objects[name].getFirstInstance());
	for (const inst of [hunter, trap, light, wind]) inst.isVisible = false;
	for (const name of ["Dim", "EndTitle", "EndText"]) runtime.objects[name].getFirstInstance().opacity = 0;
	ambience("");
	active = false;
	delay = START_DELAY;
}

export function checkHunter(ghost, dt) {
	if (active || !isDefeated() || !isAlive())
		return;
	delay -= dt;
	if (delay > 0)
		return;
	active = true;
	center = arenaX();
	ghostSize = Math.abs(ghost.width);
	step = -1;
	time = 0;
	stopTalking();
	hideBeam();
	freeze(ghost);
	nextStep();
}

const current = () => STEPS[step]?.[0] ?? "end";

function nextStep() {
	step++;
	time = 0;
	switch (current()) {
	case "joy":
		sound("home");
		break;
	case "arrive":
		hush();
		music("boss");
		hunter.isVisible = true;
		hunter.setAnimation("Walk");
		hunter.setPosition(center + OFFSCREEN_X, HUNTER_Y);
		face(hunter, -1);
		break;
	case "threat":
		hunter.setAnimation("Stand");
		break;
	case "throw":
		hush();
		sound("throw");
		trap.isVisible = true;
		trapFrom = { x: hunter.x - NOZZLE.x, y: hunter.y };
		break;
	case "trapped":
		trap.setAnimation("Open");
		light.isVisible = true;
		sound("trap");
		break;
	case "suck":
		hush();
		hunter.setAnimation("Suck");
		wind.isVisible = true;
		ambience("vacuum");
		break;
	case "caught":
		hunter.setAnimation("Stand");
		trap.setAnimation("Closed");
		wind.isVisible = light.isVisible = false;
		ambience("");
		sound("pop", 0.7);
		break;
	case "leave":
		hush();
		music("");
		hunter.setAnimation("Walk");
		face(hunter, 1);
		break;
	}
}

export function updateHunter(runtime, ghost, dt) {
	time += dt;
	if (step < STEPS.length && time >= STEPS[step][1])
		nextStep();

	const name = current();
	const k = step < STEPS.length ? time / STEPS[step][1] : 1;
	const spot = { x: center + GHOST_SPOT.x, y: GHOST_SPOT.y + Math.sin(runtime.gameTime * 2.5) * 5 };

	// До пылесоса призрак висит на своём месте
	if (step <= STEPS.findIndex(s => s[0] === "trapped")) {
		const glide = 1 - Math.exp(-3 * dt);
		ghost.setPosition(ghost.x + (spot.x - ghost.x) * glide, ghost.y + (spot.y - ghost.y) * glide);
		face(ghost, 1);
	}

	switch (name) {
	case "joy":
		if (time > 0.4)
			say(runtime, ghost, "Ура! Город снова чистый!", ghost);
		break;

	case "arrive":
		hunter.x = center + OFFSCREEN_X + (HUNTER_X - OFFSCREEN_X) * k;
		break;

	case "threat":
		say(runtime, hunter, "Мэра прогнал? Спасибо. Теперь твоя очередь, зелёный!", ghost);
		break;

	case "throw": {
		// Ловушка летит дугой под призрака
		trap.setPosition(trapFrom.x + (spot.x - trapFrom.x) * k, trapFrom.y + (TRAP_Y - trapFrom.y) * k - Math.sin(k * Math.PI) * 90);
		break;
	}

	case "trapped":
		trap.setPosition(spot.x, TRAP_Y);
		light.setPosition(spot.x, TRAP_Y - 6);
		light.opacity = clamp(time * 4) * 0.75;
		ghost.x += Math.sin(time * 55) * 3;
		say(runtime, ghost, "Ой! Не могу улететь! Помогите!", ghost);
		break;

	case "suck": {
		const nozzle = { x: hunter.x - NOZZLE.x, y: hunter.y + NOZZLE.y };
		const pull = k * k * k;
		const x = spot.x + (nozzle.x - spot.x) * pull;
		const y = spot.y + (nozzle.y - spot.y) * pull;
		const size = ghostSize * (1 - pull * 0.92);
		ghost.setPosition(x + Math.sin(time * 50) * 3 * (1 - k), y);
		ghost.setSize(size * (1 + k * 0.4), size * (1 - k * 0.3));
		ghost.angle = pull * Math.PI * 3;
		wind.setPosition(nozzle.x, nozzle.y);
		wind.angle = Math.atan2(spot.y - nozzle.y, spot.x - nozzle.x);
		wind.opacity = clamp(time * 3) * 0.85;
		light.opacity = 0.75 * (1 - k);
		break;
	}

	case "caught":
		ghost.isVisible = false;
		ghost.setPosition(spot.x, spot.y);     // облачко речи отодвигается от призрака, даже невидимого
		say(runtime, hunter, "Попался! Поехали в лабораторию.", ghost);
		break;

	case "leave":
		hunter.x = center + HUNTER_X + (OFFSCREEN_X - HUNTER_X) * k;
		break;
	}

	const end = name === "leave" ? time : name === "end" ? 10 : 0;
	runtime.objects.Dim.getFirstInstance().opacity = clamp(end * 0.35, 0, 0.7);
	runtime.objects.EndTitle.getFirstInstance().opacity = clamp(end - 0.8);
	runtime.objects.EndText.getFirstInstance().opacity = clamp(end - 1.5);
	if (end > 1.6 && runtime.keyboard.isKeyDown("Enter")) {
		active = false;
		clearCheckpoint();
		forgetGifts();
		resetTitle();
		runtime.goToLayout(NEXT_LAYOUT);
	}
}
