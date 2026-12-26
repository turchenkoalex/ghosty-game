// Полоска вверху экрана: сколько осталось до цели. У самой цели тает, чтобы не закрывать сцену

const FADE_TIME = 1;

let parts, marker, fill, left, width, start, finish;

export function setupProgress(runtime, level) {
	const first = name => runtime.objects[name].getFirstInstance();
	parts = ["PathBar", "PathFill", "PathGhost", "PathHome"].map(first);
	[, fill, marker] = parts;
	for (const inst of parts) inst.opacity = 1;
	left = fill.x;
	width = (first("PathBar").x - left) * 2;
	start = first("Ghost").x;
	finish = level.finishX(runtime);
}

export function updateProgress(ghost, dt, isEnding) {
	if (isEnding)
		for (const inst of parts) inst.opacity = Math.max(0, inst.opacity - dt / FADE_TIME);

	const done = Math.max(0, Math.min(1, (ghost.x - start) / (finish - start)));
	marker.x = left + width * done;
	fill.width = Math.max(1, width * done);
}
