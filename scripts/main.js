import { setupGhost, updateGhost, hurtGhost } from "./ghost.js";
import { setupSpirits, updateSpirits, findAttacker } from "./spirits.js";
import { setupBeam, updateBeam } from "./beam.js";

runOnStartup(runtime => {
	runtime.addEventListener("beforeprojectstart", () => {
		// Срабатывает и при первом запуске, и при перезапуске уровня
		runtime.getLayout("Layout 1").addEventListener("beforelayoutstart", () => {
			setupGhost(runtime);
			setupSpirits(runtime);
			setupBeam(runtime);
		});
		runtime.addEventListener("tick", () => tick(runtime));
	});
});

function tick(runtime) {
	const ghost = runtime.objects.Ghost.getFirstInstance();
	if (!ghost)
		return;

	const dt = runtime.dt;
	updateGhost(runtime, ghost, dt);
	updateBeam(runtime, ghost, dt);
	updateSpirits(ghost, dt);

	const attacker = findAttacker(ghost);
	if (attacker && hurtGhost(ghost, attacker.inst))
		attacker.retreat();
}
