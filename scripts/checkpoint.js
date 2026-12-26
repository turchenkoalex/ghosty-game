// Сохранение перед боссом: после гибели призрак возрождается у арены, а не в начале пути

import { sound } from "./audio.js";

const BEFORE_ARENA = 620;     // точка возрождения, px до центра арены
const TOAST_TIME = 2.5;

let isReached = false;        // переживает перезапуск уровня
let toast, arenaX;
let toastTime = 0;

export function setupCheckpoint(runtime, level) {
	arenaX = level.arenaX();
	toast = runtime.objects.Toast.getFirstInstance();
	toast.opacity = 0;
	toastTime = 0;
	if (!isReached)
		return;
	runtime.objects.Ghost.getFirstInstance().x = arenaX - BEFORE_ARENA;
	level.retreatAll();             // духи позади не нападают сразу после возрождения
}

export function clearCheckpoint() {
	isReached = false;
}

export function updateCheckpoint(ghost, dt) {
	if (!isReached && ghost.x > arenaX - BEFORE_ARENA) {
		isReached = true;
		toastTime = TOAST_TIME;
		sound("saved");
	}
	toastTime = Math.max(0, toastTime - dt);
	toast.opacity = Math.min(1, toastTime * 2);
}
