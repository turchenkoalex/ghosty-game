// Полоска вверху экрана: сколько осталось до дома

import { MEETING } from "./ending.js";

let marker, fill, left, width, start, finish;

export function setupProgress(runtime) {
	const first = name => runtime.objects[name].getFirstInstance();
	marker = first("PathGhost");
	fill = first("PathFill");
	left = fill.x;
	width = (first("PathBar").x - left) * 2;
	start = first("Ghost").x;
	finish = first("House").x + MEETING.x;
}

export function updateProgress(ghost) {
	const done = Math.max(0, Math.min(1, (ghost.x - start) / (finish - start)));
	marker.x = left + width * done;
	fill.width = Math.max(1, width * done);
}
