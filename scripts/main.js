import { setupSpirits } from "./spirits.js";

runOnStartup(runtime => {
	runtime.addEventListener("beforeprojectstart", () => {
		runtime.getLayout("Layout 1").addEventListener("beforelayoutstart", () => setupSpirits(runtime));
	});
});
