// Уровень 5: Луна. Призрак садится на ракете, пробивается через инопланетян и силовые поля к их тарелке.
// Босс — похитители братишки, в финале все возвращаются домой

import { updateGhost, hurtGhost } from "./ghost.js";
import { setupAliens, updateAliens, findAttacker, zapAliens, retreatAliens } from "./aliens.js";
import { setupShots, updateShots } from "./shots.js";
import { setupFields, updateFields, breakGenerators } from "./fields.js";
import { setupFlight } from "./flight.js";
import { updateBeam, delayBeam } from "./beam.js";
import { setupCitizens, updateCitizens } from "./citizens.js";
import { setupCoins, updateCoins } from "./coins.js";
import { setupPickups, updatePickups } from "./pickups.js";
import { setupInvaders, updateInvaders, hitInvaders, arenaX, arenaCenter } from "./invaders.js";
import { setupEclipse, updateEclipse } from "./eclipse.js";
import { startLanding, updateLanding } from "./landing.js";
import { setupHomecoming, checkHomecoming, updateHomecoming, shakeLaunch, isLeaving } from "./homecoming.js";
import { updateCheckpoint } from "./checkpoint.js";
import { updateCamera } from "./camera.js";
import { updateProgress } from "./progress.js";
import { updateSparks } from "./sparks.js";
import { music } from "./audio.js";

const NAME_TIME = 3;               // сколько видно название уровня

let nameTime = 0;

export const moon = {
	arenaX,
	retreatAll: retreatAliens,
	evaporateAlong: (a, b, radius, shot) => [...zapAliens(a, b, radius, shot), ...breakGenerators(a, b, radius, shot)],
	hitBoss: hitInvaders,
	finishX: arenaX,
	before: [setupShots, setupFlight, setupAliens, setupCitizens, setupCoins, setupPickups, setupFields, setupInvaders, setupEclipse],
	after: [setupHomecoming],

	start(runtime) {
		nameTime = NAME_TIME;
		delayBeam();
		music("moon");
		startLanding(runtime);
	},

	tick(runtime, ghost, dt) {
		// Название уровня появляется после посадки
		const isIntro = updateLanding(ghost, dt);
		if (!isIntro)
			nameTime = Math.max(0, nameTime - dt);
		for (const name of ["NamePlate", "TitleName", "TitleSub"]) runtime.objects[name].getFirstInstance().opacity = isIntro ? 0 : Math.min(1, nameTime);

		updateProgress(ghost, dt, isLeaving());
		updateSparks(dt);
		updateCoins(dt);
		updateEclipse(dt);
		if (isIntro) {
			updateCamera(runtime, ghost, dt, null);
			return;
		}
		if (isLeaving()) {
			updateAliens(runtime, ghost, dt);
			updateHomecoming(ghost, dt);
			updateCamera(runtime, ghost, dt, arenaCenter());
			shakeLaunch();
			return;
		}

		updateGhost(runtime, ghost, dt);
		updateAliens(runtime, ghost, dt);
		updateShots(ghost, dt);
		updateBeam(runtime, ghost, dt);
		updateInvaders(runtime, ghost, dt);
		updatePickups(runtime, ghost, dt);
		updateCheckpoint(ghost, dt);
		updateCitizens(runtime, ghost, dt);
		updateFields(ghost, dt);

		const attacker = findAttacker(ghost);
		if (attacker)
			hurtGhost(ghost, attacker);

		updateCamera(runtime, ghost, dt, arenaCenter());
		checkHomecoming(ghost);
	}
};
