import { setupAudio, updateAudio } from "./audio.js";
import { setupGhost } from "./ghost.js";
import { setupBeam } from "./beam.js";
import { setupSpeech } from "./speech.js";
import { setupSparks } from "./sparks.js";
import { setupProgress } from "./progress.js";
import { setupCheckpoint, loadPlaces, resumePlace } from "./checkpoint.js";
import { setupCamera } from "./camera.js";
import { forest } from "./forest.js";
import { city } from "./city.js";
import { lab } from "./lab.js";
import { factory } from "./factory.js";
import { moon } from "./moon.js";
import { shop } from "./shop.js";
import { slots } from "./slots.js";
import { loadCoins } from "./coins.js";
import { loadGoods } from "./goods.js";
import { loadPassed } from "./title.js";
import { setupPause, updatePause } from "./pause.js";
import { setupOutfit, updateOutfit } from "./outfit.js";

const LEVELS = { "Layout 1": forest, "Layout 2": city, "Layout 3": lab, "Layout 4": factory, "Layout 5": moon, "Shop": shop, "Slots": slots };

let level = null;

runOnStartup(runtime => {
	runtime.addEventListener("beforeprojectstart", async () => {
		// Срабатывает и при первом запуске, и при перезапуске уровня
		for (const [name, next] of Object.entries(LEVELS))
			runtime.getLayout(name).addEventListener("beforelayoutstart", () => setup(runtime, next));
		runtime.addEventListener("tick", () => tick(runtime));
		await Promise.all([loadCoins(runtime), loadGoods(runtime), loadPlaces(runtime)]);
		await loadPassed(runtime);
	});
});

// Порядок важен: сохранение ставит призрака к арене, камера и остальное берут его новое место
function setup(runtime, next) {
	level = next;
	if (!level.isScreen)
		resumePlace(runtime);
	// Экрану без игры (магазину) не нужны жизни, луч и полоска пути
	const play = level.isScreen ? [[], []] : [[setupGhost, setupBeam, setupSparks], [setupProgress, setupCheckpoint, setupCamera, setupPause]];
	for (const init of [setupAudio, setupSpeech, ...play[0], ...level.before, ...play[1], setupOutfit, ...level.after])
		init(runtime, level);
	level.start(runtime);
}

function tick(runtime) {
	const ghost = runtime.objects.Ghost.getFirstInstance();
	if (!ghost)
		return;
	updateAudio();
	if (!level.isScreen && updatePause(runtime))
		return;
	level.tick(runtime, ghost, runtime.dt);
	updateOutfit(ghost, runtime.dt);
}
