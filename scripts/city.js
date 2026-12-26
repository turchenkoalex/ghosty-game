// Уровень 2: город. Духи людей кидаются мусором, горожане помогают, босс — дух мэра, в конце охотник ловит призрака

import { updateGhost, hurtGhost } from "./ghost.js";
import { setupCitySpirits, updateCitySpirits, findAttacker, evaporateAlong, retreatAll } from "./cityspirits.js";
import { setupTrash, updateTrash } from "./trash.js";
import { updateBeam, delayBeam } from "./beam.js";
import { setupCitizens, updateCitizens } from "./citizens.js";
import { setupCoins, updateCoins } from "./coins.js";
import { setupMayor, updateMayor, hitMayor, arenaX, arenaCenter } from "./mayor.js";
import { setupHunter, checkHunter, updateHunter, isCaught } from "./hunter.js";
import { updateCheckpoint } from "./checkpoint.js";
import { updateCamera } from "./camera.js";
import { updateProgress } from "./progress.js";
import { updateSparks } from "./sparks.js";
import { music } from "./audio.js";

const NAME_TIME = 3;               // сколько видно название уровня

let nameTime = 0;

export const city = {
	evaporateAlong, arenaX, retreatAll,
	hitBoss: hitMayor,
	finishX: arenaX,
	before: [setupTrash, setupCitySpirits, setupCitizens, setupCoins, setupMayor],
	after: [setupHunter],

	start() {
		nameTime = NAME_TIME;
		delayBeam();
		music("city");
	},

	tick(runtime, ghost, dt) {
		nameTime = Math.max(0, nameTime - dt);
		for (const name of ["NamePlate", "TitleName", "TitleSub"]) runtime.objects[name].getFirstInstance().opacity = Math.min(1, nameTime);

		updateCitySpirits(runtime, ghost, dt);
		updateProgress(ghost, dt, isCaught());
		updateSparks(dt);
		updateCoins(dt);
		if (isCaught()) {
			updateHunter(runtime, ghost, dt);
			updateCamera(runtime, ghost, dt, arenaCenter());
			return;
		}

		updateGhost(runtime, ghost, dt);
		updateBeam(runtime, ghost, dt);
		updateMayor(runtime, ghost, dt);
		updateTrash(ghost, dt);
		updateCheckpoint(ghost, dt);
		updateCitizens(runtime, ghost, dt);

		const attacker = findAttacker(ghost);
		if (attacker && hurtGhost(ghost, attacker.inst))
			attacker.retreat();

		updateCamera(runtime, ghost, dt, arenaCenter());
		checkHunter(ghost, dt);
	}
};
