// Пауза: Esc, P или кнопка в правом нижнем углу. Отсюда можно продолжить или выйти на стартовый экран

import { isTitle, resetTitle } from "./title.js";
import { clearCheckpoint } from "./checkpoint.js";
import { delayBeam } from "./beam.js";
import { sound, music, ambience } from "./audio.js";
import { createMenuInput, isOver } from "./menuinput.js";

const EXIT_LAYOUT = "Layout 1";    // стартовый экран
const KEYS = {
	toggle: ["Escape", "KeyP"], act: ["Enter", "Space"],
	up: ["ArrowUp", "KeyW", "ArrowLeft", "KeyA"], down: ["ArrowDown", "KeyS", "ArrowRight", "KeyD"]
};
const MENU_TYPES = ["PauseShade", "PausePanel", "PauseOption", "PauseText"];
const RESUME = 0;
const EXIT = 1;

let icon, menu, options, readInput;
let isPaused = false;
let selected = RESUME;

export function setupPause(runtime) {
	const all = type => runtime.objects[type].getAllInstances();
	icon = runtime.objects.PauseIcon.getFirstInstance();
	menu = MENU_TYPES.flatMap(all);
	options = all("PauseOption").sort((a, b) => a.y - b.y);
	readInput = createMenuInput(KEYS);
	setPaused(runtime, false);
}

// Время останавливается целиком: движение, анимации и таймеры
function setPaused(runtime, next) {
	isPaused = next;
	runtime.timeScale = next ? 0 : 1;
	for (const inst of menu) inst.isVisible = next;
	icon.isVisible = !next && !isTitle();
}

// Возвращает true, пока игра стоит на паузе
export function updatePause(runtime) {
	if (isTitle())
		return false;
	const { toggle, act, up, down, pointer } = readInput(runtime);

	if (!isPaused) {
		if (!toggle && !(pointer.isClick && isOver(icon, pointer)))
			return false;
		selected = RESUME;
		sound("pop", 0.8);
		setPaused(runtime, true);
	} else {
		const pointed = options.findIndex(option => isOver(option, pointer));
		const next = pointed >= 0 && (pointer.isMoved || pointer.isClick) ? pointed : up ? RESUME : down ? EXIT : selected;
		if (next !== selected)
			sound("pop", 1.5);
		selected = next;

		const isChosen = act || (pointer.isClick && pointed >= 0);
		if (isChosen && selected === EXIT) {
			leave(runtime);
			return true;
		}
		if (toggle || isChosen) {
			sound("pop", 1.2);
			delayBeam();             // щелчок по кнопке не должен стать выстрелом
			setPaused(runtime, false);
			return false;
		}
	}
	options.forEach((option, i) => { option.animationFrame = i === selected ? 0 : 1; });
	return true;
}

function leave(runtime) {
	sound("pop", 0.6);
	music("");
	ambience("");
	clearCheckpoint();              // иначе следующий уровень начался бы у арены
	resetTitle();
	runtime.timeScale = 1;
	runtime.goToLayout(EXIT_LAYOUT);
}
