// Уровень 3: побег из лаборатории. Роботы ловят призрака, в клетках сидят пленники, босс — охотник

import { updateGhost, hurtGhost } from "./ghost.js";
import { setupRobots, updateRobots, findAttacker, breakAlong, retreatAll } from "./robots.js";
import { setupNets, updateNets } from "./nets.js";
import { updateBeam, delayBeam } from "./beam.js";
import { setupPrisoners, updatePrisoners } from "./prisoners.js";
import { setupCoins, updateCoins } from "./coins.js";
import { setupPickups, updatePickups } from "./pickups.js";
import { setupHuntBoss, updateHuntBoss, hitHunter, arenaX, arenaCenter } from "./huntboss.js";
import { setupEscape, updateRemote, updateEscape, isEscaping } from "./escape.js";
import { startJar, updateJar } from "./jar.js";
import { updateCheckpoint } from "./checkpoint.js";
import { updateCamera } from "./camera.js";
import { updateProgress } from "./progress.js";
import { updateSparks } from "./sparks.js";
import { music } from "./audio.js";

const NAME_TIME = 3;               // сколько видно название уровня

let nameTime = 0;

export const lab = {
	arenaX, retreatAll,
	evaporateAlong: breakAlong,
	hitBoss: hitHunter,
	finishX: arenaX,
	before: [setupNets, setupRobots, setupPrisoners, setupCoins, setupPickups, setupHuntBoss],
	after: [setupEscape],

	start(runtime) {
		startJar(runtime);
		nameTime = NAME_TIME;
		delayBeam();
		music("lab");
	},

	tick(runtime, ghost, dt) {
		// Название уровня появляется, когда призрак выбрался из банки
		const isInJar = updateJar(ghost, dt);
		if (!isInJar)
			nameTime = Math.max(0, nameTime - dt);
		for (const name of ["NamePlate", "TitleName", "TitleSub"]) runtime.objects[name].getFirstInstance().opacity = isInJar ? 0 : Math.min(1, nameTime);

		updateProgress(ghost, dt, isEscaping());
		updateSparks(dt);
		updateCoins(dt);
		if (isEscaping()) {
			updateRobots(runtime, ghost, dt);
			updateEscape(runtime, ghost, dt);
			updateCamera(runtime, ghost, dt, arenaCenter());
			return;
		}

		if (isInJar) {
			updateCamera(runtime, ghost, dt, null);
			return;
		}

		updateGhost(runtime, ghost, dt);
		updateRobots(runtime, ghost, dt);
		updateBeam(runtime, ghost, dt);
		updateHuntBoss(runtime, ghost, dt);
		updateNets(runtime, ghost, dt);
		updatePickups(runtime, ghost, dt);
		updateCheckpoint(ghost, dt);
		// На арене говорят охотник и пульт, пленники молчат
		updatePrisoners(runtime, ghost, dt, arenaCenter() !== null);
		updateRemote(runtime, ghost, dt);

		const attacker = findAttacker(ghost);
		if (attacker && hurtGhost(ghost, attacker.inst))
			attacker.retreat();

		updateCamera(runtime, ghost, dt, arenaCenter());
	}
};
