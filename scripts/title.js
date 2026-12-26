// Стартовый экран: название и управление. Показывается один раз, до начала игры

import { sound, music } from "./audio.js";

const TITLE_TYPES = ["TitlePanel", "TitleName", "TitleSub", "TitleStart", "Keycap", "KeyLabel"];
const HUD_TYPES = ["Life", "PathBar", "PathFill", "PathGhost", "PathHome"];
const GHOST_Y = 212;

let isStarted = false;        // переживает перезапуск уровня
let clock = 0;
let wasPressed = true;        // клавиша, зажатая до показа, не запускает игру

export const isTitle = () => !isStarted;

export function setupTitle(runtime) {
	toggle(runtime, TITLE_TYPES, !isStarted);
	toggle(runtime, HUD_TYPES, isStarted);
	runtime.objects.Ghost.getFirstInstance().behaviors["8Direction"].isEnabled = isStarted;
}

function toggle(runtime, types, isVisible) {
	for (const type of types)
		for (const inst of runtime.objects[type].getAllInstances()) inst.isVisible = isVisible;
}

// Возвращает true в момент старта
export function updateTitle(runtime, ghost, dt) {
	clock += dt;
	ghost.y = GHOST_Y + Math.sin(clock * 2) * 6;
	runtime.objects.TitleStart.getFirstInstance().opacity = 0.8 + Math.sin(clock * 4) * 0.2;

	const keys = runtime.keyboard;
	const isPressed = runtime.mouse.isMouseButtonDown(0) || keys.isKeyDown("Enter") || keys.isKeyDown("Space");
	const isStarting = isPressed && !wasPressed;
	wasPressed = isPressed;
	if (isStarting) {
		isStarted = true;
		setupTitle(runtime);
		sound("start");
		music("forest");
	}
	return isStarting;
}
