import { setupGhost, updateGhost, hurtGhost } from "./ghost.js";
import { setupSpirits, updateSpirits, findAttacker } from "./spirits.js";
import { setupBeam, updateBeam } from "./beam.js";
import { setupSpeech } from "./speech.js";
import { setupResidents, updateResidents } from "./residents.js";
import { setupSparks, updateSparks } from "./sparks.js";
import { setupBoss, updateBoss } from "./boss.js";
import { setupCheckpoint, updateCheckpoint } from "./checkpoint.js";
import { setupCamera, updateCamera } from "./camera.js";
import { setupProgress, updateProgress } from "./progress.js";
import { setupEnding, checkEnding, updateEnding, isEnding } from "./ending.js";

runOnStartup(runtime => {
	runtime.addEventListener("beforeprojectstart", () => {
		// Срабатывает и при первом запуске, и при перезапуске уровня
		runtime.getLayout("Layout 1").addEventListener("beforelayoutstart", () => {
			for (const setup of [setupGhost, setupSpirits, setupBeam, setupSparks, setupSpeech, setupResidents, setupBoss, setupProgress, setupCheckpoint, setupCamera, setupEnding])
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
	updateSparks(dt);
	if (isEnding()) {
		updateEnding(runtime, ghost, dt);
		return;
	}

	updateGhost(runtime, ghost, dt);
	updateBeam(runtime, ghost, dt);
	updateBoss(runtime, ghost, dt);
	updateCheckpoint(ghost, dt);
	updateResidents(runtime, ghost, dt);

	const attacker = findAttacker(ghost);
	if (attacker && hurtGhost(ghost, attacker.inst))
		attacker.retreat();

	updateCamera(runtime, ghost, dt);
	checkEnding(ghost);
}
