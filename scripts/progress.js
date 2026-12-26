// Полоска вверху экрана: сколько осталось до дома. У самого дома тает, чтобы не закрывать сцену

import { MEETING, isEnding } from "./ending.js";

const FADE_TIME = 1;

let parts, marker, fill, left, width, start, finish;

export function setupProgress(runtime) {
	const first = name => runtime.objects[name].getFirstInstance();
	parts = ["PathBar", "PathFill", "PathGhost", "PathHome"].map(first);
	[, fill, marker] = parts;
	for (const inst of parts) inst.opacity = 1;
	left = fill.x;
	width = (first("PathBar").x - left) * 2;
	start = first("Ghost").x;
	finish = first("House").x + MEETING.x;
}

export function updateProgress(ghost, dt) {
	if (isEnding())
		for (const inst of parts) inst.opacity = Math.max(0, inst.opacity - dt / FADE_TIME);

	const done = Math.max(0, Math.min(1, (ghost.x - start) / (finish - start)));
	marker.x = left + width * done;
	fill.width = Math.max(1, width * done);
}
