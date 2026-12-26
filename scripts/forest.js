// Уровень 1: лес. Путь домой, босс — дух оленя, встреча с семьёй

import { isTitle, setupTitle, updateTitle } from "./title.js";
import { updateGhost, hurtGhost } from "./ghost.js";
import { setupSpirits, updateSpirits, findAttacker, evaporateAlong, retreatAll } from "./spirits.js";
import { setupCoins, updateCoins } from "./coins.js";
import { setupPickups, updatePickups } from "./pickups.js";
import { updateBeam, delayBeam } from "./beam.js";
import { setupResidents, updateResidents } from "./residents.js";
import { setupBoss, updateBoss, hitBoss, arenaX, arenaCenter } from "./boss.js";
import { updateCheckpoint } from "./checkpoint.js";
import { setupCrows, updateCrows } from "./crows.js";
import { setupWeather, updateWeather } from "./weather.js";
import { updateCamera } from "./camera.js";
import { updateProgress } from "./progress.js";
import { updateSparks } from "./sparks.js";
import { music } from "./audio.js";
import { setupEnding, checkEnding, updateEnding, isEnding, finishX } from "./ending.js";

export const forest = {
	evaporateAlong, hitBoss, arenaX, retreatAll, finishX,
	before: [setupSpirits, setupResidents, setupCoins, setupPickups, setupBoss],
	after: [setupCrows, setupWeather, setupTitle, setupEnding],

	start() {
		if (isTitle())
			return;
		delayBeam();
		music("forest");
	},

	tick(runtime, ghost, dt) {
		if (isTitle()) {
			// Лес тоже запускается заново: призрак получает всё купленное в магазине
			const layout = updateTitle(runtime, ghost, dt);
			if (layout)
				runtime.goToLayout(layout);
			return;
		}

		updateSpirits(ghost, dt);
		updateProgress(ghost, dt, isEnding());
		updateSparks(dt);
		updateCoins(dt);
		updateWeather(dt);
		if (isEnding()) {
			updateEnding(runtime, ghost, dt);
			return;
		}

		updateGhost(runtime, ghost, dt);
		updateBeam(runtime, ghost, dt);
		updateBoss(runtime, ghost, dt);
		updatePickups(runtime, ghost, dt);
		updateCheckpoint(ghost, dt);
		updateCrows(runtime, ghost, dt);
		updateResidents(runtime, ghost, dt);

		const attacker = findAttacker(ghost);
		if (attacker && hurtGhost(ghost, attacker.inst))
			attacker.retreat();

		updateCamera(runtime, ghost, dt, arenaCenter());
		checkEnding(ghost);
	}
};
