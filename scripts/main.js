import { setupAudio, updateAudio } from "./audio.js";
import { setupGhost, updateGhost, hurtGhost } from "./ghost.js";
import { setupSpirits, updateSpirits, findAttacker } from "./spirits.js";
import { setupBeam, updateBeam, delayBeam } from "./beam.js";
import { setupSpeech } from "./speech.js";
import { setupResidents, updateResidents } from "./residents.js";
import { setupSparks, updateSparks } from "./sparks.js";
import { setupBoss, updateBoss } from "./boss.js";
import { setupCheckpoint, updateCheckpoint } from "./checkpoint.js";
import { setupCrows, updateCrows } from "./crows.js";
import { setupWeather, updateWeather } from "./weather.js";
import { setupCamera, updateCamera } from "./camera.js";
import { setupTitle, updateTitle, isTitle } from "./title.js";
import { setupProgress, updateProgress } from "./progress.js";
import { setupEnding, checkEnding, updateEnding, isEnding } from "./ending.js";

runOnStartup(runtime => {
	runtime.addEventListener("beforeprojectstart", () => {
		// Срабатывает и при первом запуске, и при перезапуске уровня
		runtime.getLayout("Layout 1").addEventListener("beforelayoutstart", () => {
			for (const setup of [setupAudio, setupGhost, setupSpirits, setupBeam, setupSparks, setupSpeech, setupResidents, setupBoss, setupProgress, setupCheckpoint, setupCrows, setupWeather, setupCamera, setupTitle, setupEnding])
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
	updateAudio();
	if (isTitle()) {
		if (updateTitle(runtime, ghost, dt))
			delayBeam();
		return;
	}

	updateSpirits(ghost, dt);
	updateProgress(ghost, dt);
	updateSparks(dt);
	updateWeather(dt);
	if (isEnding()) {
		updateEnding(runtime, ghost, dt);
		return;
	}

	updateGhost(runtime, ghost, dt);
	updateBeam(runtime, ghost, dt);
	updateBoss(runtime, ghost, dt);
	updateCheckpoint(ghost, dt);
	updateCrows(runtime, ghost, dt);
	updateResidents(runtime, ghost, dt);

	const attacker = findAttacker(ghost);
	if (attacker && hurtGhost(ghost, attacker.inst))
		attacker.retreat();

	updateCamera(runtime, ghost, dt);
	checkEnding(ghost);
}
