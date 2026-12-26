// Ввод для меню и магазина: каждое нажатие клавиши или мыши срабатывает один раз

const LAYER = "HUD";

export const isOver = (inst, { x, y }) => Math.abs(x - inst.x) < Math.abs(inst.width) / 2 && Math.abs(y - inst.y) < inst.height / 2;

// keys: { действие: [коды клавиш] }. Возвращает функцию, которую вызывают раз в кадр:
// она отдаёт нажатые действия и указатель { x, y, isClick, isMoved }
export function createMenuInput(keys) {
	let held = null;               // null: первый кадр, уже зажатые клавиши не считаются
	let last = { x: null, y: null };

	return runtime => {
		const down = new Set(Object.values(keys).flat().filter(code => runtime.keyboard.isKeyDown(code)));
		if (runtime.mouse.isMouseButtonDown(0))
			down.add("click");
		const isFresh = code => held !== null && down.has(code) && !held.has(code);
		const x = runtime.mouse.getMouseX(LAYER);
		const y = runtime.mouse.getMouseY(LAYER);
		const input = Object.fromEntries(Object.entries(keys).map(([name, codes]) => [name, codes.some(isFresh)]));
		input.pointer = { x, y, isClick: isFresh("click"), isMoved: x !== last.x || y !== last.y };
		held = down;
		last = { x, y };
		return input;
	};
}
