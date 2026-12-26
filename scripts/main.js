import { setupGhost, updateGhost, hurtGhost } from "./ghost.js";
import { setupSpirits, updateSpirits, findAttacker } from "./spirits.js";
import { setupBeam, updateBeam } from "./beam.js";
import { setupSpeech } from "./speech.js";
import { setupResidents, updateResidents } from "./residents.js";
import { setupProgress, updateProgress } from "./progress.js";
import { setupEnding, checkEnding, updateEnding, isEnding } from "./ending.js";

runOnStartup(runtime => {
	runtime.addEventListener("beforeprojectstart", () => {
		// Срабатывает и при первом запуске, и при перезапуске уровня
		runtime.getLayout("Layout 1").addEventListener("beforelayoutstart", () => {
			for (const setup of [setupGhost, setupSpirits, setupBeam, setupSpeech, setupResidents, setupProgress, setupEnding])
				setup(runtime);
		});
		runtime.addEventListener("tick", () => tick(runtime));
	});
});

function tick(runtime) {
	const ghost = runtime.objects.Ghost.getFirstInstance();
	if (!ghost)
		return;

	const dt = runtime.dt;
	updateSpirits(ghost, dt);
	updateProgress(ghost);
	if (isEnding()) {
		updateEnding(runtime, ghost, dt);
		return;
	}

	updateGhost(runtime, ghost, dt);
	updateBeam(runtime, ghost, dt);
	updateResidents(runtime, ghost, dt);

	const attacker = findAttacker(ghost);
	if (attacker && hurtGhost(ghost, attacker.inst))
		attacker.retreat();

	runtime.layout.scrollTo(ghost.x, ghost.y);
	checkEnding(ghost);
}
