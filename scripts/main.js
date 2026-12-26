import { setupAudio, updateAudio } from "./audio.js";
import { setupGhost } from "./ghost.js";
import { setupBeam } from "./beam.js";
import { setupSpeech } from "./speech.js";
import { setupSparks } from "./sparks.js";
import { setupProgress } from "./progress.js";
import { setupCheckpoint } from "./checkpoint.js";
import { setupCamera } from "./camera.js";
import { forest } from "./forest.js";
import { city } from "./city.js";
import { lab } from "./lab.js";

const LEVELS = { "Layout 1": forest, "Layout 2": city, "Layout 3": lab };

let level = null;

runOnStartup(runtime => {
	runtime.addEventListener("beforeprojectstart", () => {
		// Срабатывает и при первом запуске, и при перезапуске уровня
		for (const [name, next] of Object.entries(LEVELS))
			runtime.getLayout(name).addEventListener("beforelayoutstart", () => setup(runtime, next));
		runtime.addEventListener("tick", () => tick(runtime));
	});
});

// Порядок важен: сохранение ставит призрака к арене, камера и остальное берут его новое место
function setup(runtime, next) {
	level = next;
	for (const init of [setupAudio, setupGhost, setupBeam, setupSparks, setupSpeech, ...level.before, setupProgress, setupCheckpoint, setupCamera, ...level.after])
		init(runtime, level);
	level.start(runtime);
}

function tick(runtime) {
	const ghost = runtime.objects.Ghost.getFirstInstance();
	if (!ghost)
		return;
	updateAudio();
	level.tick(runtime, ghost, runtime.dt);
}
