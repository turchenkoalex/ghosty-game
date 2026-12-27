// Уровень 4: завод. Инопланетяне украли братишку, призрак собирает детали ракеты среди злых машин.
// Босс — дух директора с бухгалтершей, в финале сборка, зажигание и полёт на Луну

import { updateGhost, hurtGhost } from "./ghost.js";
import { setupMachines, updateMachines, findAttacker, breakAlong, retreatAll } from "./machines.js";
import { setupTrash, updateTrash } from "./trash.js";
import { setupShots, updateShots } from "./shots.js";
import { setupParts, updateParts } from "./parts.js";
import { updateBeam, delayBeam } from "./beam.js";
import { setupCitizens, updateCitizens } from "./citizens.js";
import { setupCoins, updateCoins } from "./coins.js";
import { setupPickups, updatePickups } from "./pickups.js";
import { setupDirector, updateDirector, hitDirector, arenaX, arenaCenter } from "./director.js";
import { startBrother, updateBrother } from "./brother.js";
import { setupRocket, checkRocket, updateRocket, shakeCamera, isFlying } from "./rocket.js";
import { updateCheckpoint } from "./checkpoint.js";
import { updateCamera } from "./camera.js";
import { updateProgress } from "./progress.js";
import { updateSparks } from "./sparks.js";
import { music } from "./audio.js";

const NAME_TIME = 3;               // сколько видно название уровня

let nameTime = 0;

export const factory = {
	arenaX, retreatAll,
	evaporateAlong: breakAlong,
	hitBoss: hitDirector,
	finishX: arenaX,
	before: [setupTrash, setupShots, setupMachines, setupCitizens, setupCoins, setupPickups, setupParts, setupDirector],
	after: [setupRocket],

	start(runtime) {
		nameTime = NAME_TIME;
		delayBeam();
		music("factory");
		startBrother(runtime);
	},

	tick(runtime, ghost, dt) {
		// Название уровня появляется после сцены с братишкой
		const isIntro = updateBrother(ghost, dt);
		if (!isIntro)
			nameTime = Math.max(0, nameTime - dt);
		for (const name of ["NamePlate", "TitleName", "TitleSub"]) runtime.objects[name].getFirstInstance().opacity = isIntro ? 0 : Math.min(1, nameTime);

		updateProgress(ghost, dt, isFlying());
		updateSparks(dt);
		updateCoins(dt);
		if (isIntro) {
			updateCamera(runtime, ghost, dt, null);
			return;
		}
		if (isFlying()) {
			updateMachines(runtime, ghost, dt);
			updateTrash(ghost, dt);
			updateRocket(ghost, dt);
			updateCamera(runtime, ghost, dt, arenaCenter());
			shakeCamera();
			return;
		}

		updateGhost(runtime, ghost, dt);
		updateMachines(runtime, ghost, dt);
		updateShots(ghost, dt);
		updateBeam(runtime, ghost, dt);
		updateDirector(runtime, ghost, dt);
		updateTrash(ghost, dt);
		updatePickups(runtime, ghost, dt);
		updateCheckpoint(ghost, dt);
		updateCitizens(runtime, ghost, dt);
		updateParts(runtime, ghost, dt);

		const attacker = findAttacker(ghost);
		if (attacker && hurtGhost(ghost, attacker.inst))
			attacker.retreat();

		updateCamera(runtime, ghost, dt, arenaCenter());
		checkRocket(ghost);
	}
};
