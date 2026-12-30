// Управление пальцами: стики и кнопки на свободном месте вокруг игры, саму игру не закрывают.
// Для скриптов это обычные клавиши и мышь, поэтому игра о пальцах ничего не знает

const RING = 58;               // радиус стика, CSS-пиксели
const KNOB = 25;
const DEAD = 11;               // ближе к центру стик ничего не нажимает
const DIAGONAL = Math.sin(Math.PI / 8);      // восемь равных секторов
const HOLD_TIME = 180;         // мс: палец стоит в центре стика луча — стреляем по взгляду
const TAP_TIME = 250;          // мс: короткое касание ждёт перезарядки луча
const AIM_REACH = 3000;        // указатель далеко за экраном, чтобы не задевать кнопки игры
const COLUMN = 124;            // минимальная ширина поля сбоку
const STRIP = 148;             // высота полосы под игрой, кнопки сбоку от стиков
const STRIP_WIDTH = 620;       // на экране уже этого кнопки в полосе не помещаются
const STACK = 206;             // высота полосы, где кнопки над стиками
const GAP = 12;
const ACTION = 54;
const SMALL = 44;

// E заодно жмёт Enter: им пропускают вступления и идут дальше после финалов
const BUTTONS = [
	{ id: "pause", codes: ["Escape"], label: "Пауза", icon: '<path d="M8 5v14M16 5v14"/>' },
	{ id: "sound", codes: ["KeyM"], label: "Звук", icon: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="wave" d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' },
	{ id: "take", codes: ["KeyE", "Enter"], label: "E", hint: "да" },
	{ id: "refuse", codes: ["KeyQ"], label: "Q", hint: "нет" }
];
const MOVE_ICON = '<path d="M12 2l3 4H9zM12 22l3-4H9zM2 12l4-3v6zM22 12l-4-3v6z"/>';
const AIM_ICON = '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>';

const CSS = `
#touch { position: fixed; inset: 0; pointer-events: none; -webkit-tap-highlight-color: transparent; }
#touch[hidden] { display: none; }
#touch > * { position: absolute; box-sizing: border-box; }
#touch .zone, #touch button { pointer-events: auto; touch-action: none; }
#touch .ring, #touch .knob { border-radius: 50%; transform: translate(-50%, -50%); pointer-events: none; }
#touch .ring { width: ${RING * 2}px; height: ${RING * 2}px; border: 2px solid #5b4a6e; background: #2a2136aa; }
#touch .knob { width: ${KNOB * 2}px; height: ${KNOB * 2}px; background: #5b4a6e; display: grid; place-items: center; }
#touch .held { border-color: #8fd694; }
#touch .knob.held { background: #8fd694; }
#touch svg { width: 26px; height: 26px; fill: none; stroke: #e9dcc9; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
#touch button { margin: 0; padding: 0; border: 2px solid #5b4a6e; border-radius: 14px; background: #2a2136; color: #e9dcc9;
	font: 600 21px/1 system-ui, sans-serif; display: grid; place-content: center; justify-items: center; }
#touch button small { font-size: 11px; font-weight: 400; opacity: .75; }
#touch #take { border-color: #8fd694; }
#touch #refuse { border-color: #d9776c; }
#touch button.held { background: #5b4a6e; }
#touch .silent .wave { display: none; }
`;

// Делит экран между игрой и управлением, выбирает раскладку с самой крупной игрой.
// safe: отступы от вырезов и скруглений { left, right, top, bottom }
export function arrange(width, height, ratio, safe) {
	const top = safe.top;
	const tall = height - top - safe.bottom;
	const fitted = (w, h) => Math.max(0, Math.min(w / ratio, h));      // высота игры
	const column = Math.max(COLUMN, safe.left, safe.right);
	const strip = width >= STRIP_WIDTH ? STRIP : STACK;
	const beside = fitted(width - column * 2, tall);
	const above = fitted(width, tall - strip);
	const isBeside = beside >= above;
	const h = Math.max(beside, above), w = h * ratio;
	const x = (width - w) / 2;
	const buttons = {};
	const put = (id, bx, by, size) => { buttons[id] = { x: bx, y: by, size }; };

	if (isBeside) {
		const y = top + (tall - h) / 2;
		const ring = { y: height - RING - GAP, left: x / 2, right: width - x / 2 };
		const row = Math.max(GAP, top);
		put("pause", x / 2 - SMALL - 4, row, SMALL);
		put("sound", x / 2 + 4, row, SMALL);
		// Кнопки у самой игры: по краю экрана может быть вырез
		const inner = x + w + 8, upper = ring.y - RING - 8 - ACTION;
		put("take", inner, upper, ACTION);
		put("refuse", inner, upper - ACTION - 8, ACTION);
		return {
			game: { x, y, width: w, height: h },
			left: { x: 0, y: 0, width: x, height, home: { x: ring.left, y: ring.y } },
			right: { x: x + w, y: 0, width: x, height, home: { x: ring.right, y: ring.y } },
			buttons
		};
	}

	const spare = tall - h - strip;
	const lift = Math.min(120, spare * 0.3);         // на высоком экране стики ближе к середине, под пальцы
	const y = top + (spare - lift) / 2;
	const low = y + h;
	const ringY = height - safe.bottom - GAP - RING - lift;
	const leftX = safe.left + GAP * 1.5 + RING, rightX = width - safe.right - GAP * 1.5 - RING;
	if (strip === STRIP) {
		const from = leftX + RING + GAP * 1.5, to = rightX - RING - GAP * 1.5;
		put("pause", from, ringY - SMALL / 2, SMALL);
		put("sound", from + SMALL + GAP, ringY - SMALL / 2, SMALL);
		put("take", to - ACTION, ringY - ACTION / 2, ACTION);
		put("refuse", to - ACTION * 2 - GAP, ringY - ACTION / 2, ACTION);
	} else {
		const row = ringY - RING - 8 - ACTION;
		put("pause", leftX - SMALL - 5, row + 5, SMALL);
		put("sound", leftX + 5, row + 5, SMALL);
		put("take", rightX + 4, row, ACTION);
		put("refuse", rightX - ACTION - 4, row, ACTION);
	}
	return {
		game: { x, y, width: w, height: h },
		left: { x: 0, y: low, width: width / 2, height: height - low, home: { x: leftX, y: ringY } },
		right: { x: width / 2, y: low, width: width / 2, height: height - low, home: { x: rightX, y: ringY } },
		buttons
	};
}

const clamp = (value, from, to) => Math.max(from, Math.min(to, value));

function place(element, { x, y }) {
	element.style.left = `${x}px`;
	element.style.top = `${y}px`;
}

// Стик появляется там, куда лёг палец, и тянется за ним
class Stick {
	x = 0;                      // смещение пальца от центра
	y = 0;
	isHeld = false;
	tapUntil = 0;               // коснулись и отпустили, не сдвинув: до этого времени нажатие в силе
	hasMoved = false;
	since = 0;
	#pointer = null;
	#center = null;
	#area = null;

	constructor(root, icon) {
		const add = className => root.appendChild(Object.assign(document.createElement("div"), { className }));
		this.zone = add("zone");
		this.ring = add("ring");
		this.knob = add("knob");
		this.knob.innerHTML = `<svg viewBox="0 0 24 24">${icon}</svg>`;
		this.zone.addEventListener("pointerdown", e => {
			if (this.#pointer !== null)
				return;
			this.#pointer = e.pointerId;
			this.zone.setPointerCapture(e.pointerId);
			this.#center = { x: e.clientX, y: e.clientY };
			this.isHeld = true;
			this.hasMoved = false;
			this.since = performance.now();
			this.#move(e);
		});
		this.zone.addEventListener("pointermove", e => {
			if (e.pointerId === this.#pointer)
				this.#move(e);
		});
		for (const name of ["pointerup", "pointercancel"])
			this.zone.addEventListener(name, e => {
				if (e.pointerId !== this.#pointer)
					return;
				if (name === "pointerup" && !this.hasMoved && performance.now() - this.since < HOLD_TIME)
					this.tapUntil = performance.now() + TAP_TIME;
				this.release();
			});
	}

	get isMoved() { return Math.hypot(this.x, this.y) > DEAD; }

	#move({ clientX, clientY }) {
		const c = this.#center, a = this.#area;
		const far = Math.hypot(clientX - c.x, clientY - c.y);
		if (far > RING) {
			// Центр едет следом, но из своего поля не выходит
			c.x = clamp(clientX - (clientX - c.x) / far * RING, a.x, a.x + a.width);
			c.y = clamp(clientY - (clientY - c.y) / far * RING, a.y, a.y + a.height);
		}
		this.x = clientX - c.x;
		this.y = clientY - c.y;
		this.hasMoved ||= this.isMoved;
		this.#draw();
	}

	release() {
		this.#pointer = this.#center = null;
		this.isHeld = false;
		this.x = this.y = 0;
		this.#draw();
	}

	setArea(area) {
		this.#area = area;
		place(this.zone, area);
		this.zone.style.width = `${area.width}px`;
		this.zone.style.height = `${area.height}px`;
		this.release();
	}

	#draw() {
		const c = this.#center ?? this.#area?.home;
		if (!c)
			return;
		const k = Math.min(1, (RING - KNOB / 2) / (Math.hypot(this.x, this.y) || 1));
		place(this.ring, c);
		place(this.knob, { x: c.x + this.x * k, y: c.y + this.y * k });
		for (const part of [this.ring, this.knob]) part.classList.toggle("held", this.isHeld);
	}
}

export class TouchControls {
	isActive = matchMedia("(pointer: coarse)").matches;
	#root = document.createElement("div");
	#probe = document.createElement("div");
	#move;
	#aim;
	#buttons;
	#size = "";
	#game = null;
	#keys = new Set();          // клавиши, которые сейчас держат пальцы
	#isFiring = false;
	#direction = null;

	constructor() {
		const style = document.createElement("style");
		style.textContent = CSS;
		document.head.append(style);
		this.#probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
		this.#root.id = "touch";
		this.#move = new Stick(this.#root, MOVE_ICON);
		this.#aim = new Stick(this.#root, AIM_ICON);
		this.#buttons = BUTTONS.map(data => this.#createButton(data));
		document.body.append(this.#probe, this.#root);

		// Касания управления не должны двигать указатель игры
		for (const name of ["pointerdown", "pointermove", "pointerup", "pointercancel"])
			this.#root.addEventListener(name, e => e.stopPropagation());
		// Свайп от края в Safari листает историю
		this.#root.addEventListener("touchstart", e => {
			const { clientX } = e.changedTouches[0];
			if (clientX < 32 || clientX > innerWidth - 32)
				e.preventDefault();
		}, { passive: false });
		// Планшет с клавиатурой: печатают — управление прячется, коснулись экрана — возвращается
		window.addEventListener("keydown", () => { this.isActive = false; });
		window.addEventListener("pointerdown", e => { this.isActive ||= e.pointerType === "touch"; }, true);
		window.addEventListener("blur", () => this.#release());
	}

	#createButton({ id, codes, label, hint, icon }) {
		const element = Object.assign(document.createElement("button"), { id, type: "button", tabIndex: -1 });
		element.innerHTML = icon ? `<svg viewBox="0 0 24 24">${icon}</svg>` : `${label}<small>${hint}</small>`;
		element.setAttribute("aria-label", hint ? `${label}, ${hint}` : label);
		// isFresh: даже самое короткое касание игра увидит хотя бы один кадр
		const button = { id, codes, element, isHeld: false, isFresh: false };
		element.addEventListener("pointerdown", () => {
			button.isHeld = button.isFresh = true;
			element.classList.add("held");
		});
		for (const name of ["pointerup", "pointercancel"])
			element.addEventListener(name, () => {
				button.isHeld = false;
				element.classList.remove("held");
			});
		this.#root.append(element);
		return button;
	}

	#release() {
		for (const stick of [this.#move, this.#aim]) {
			stick.release();
			stick.tapUntil = 0;
		}
		for (const button of this.#buttons) {
			button.isHeld = button.isFresh = false;
			button.element.classList.remove("held");
		}
	}

	// Место игры на экране
	arrange(width, height, ratio) {
		this.#root.hidden = !this.isActive;
		if (!this.isActive) {
			this.#size = "";
			const h = Math.min(width / ratio, height);
			return { x: (width - h * ratio) / 2, y: (height - h) / 2, width: h * ratio, height: h };
		}
		const css = getComputedStyle(this.#probe);
		const safe = { left: parseFloat(css.paddingLeft), right: parseFloat(css.paddingRight), top: parseFloat(css.paddingTop), bottom: parseFloat(css.paddingBottom) };
		const size = [width, height, ...Object.values(safe)].join();
		if (size !== this.#size) {
			this.#size = size;
			const { game, left, right, buttons } = arrange(width, height, ratio, safe);
			this.#game = game;
			this.#move.setArea(left);
			this.#aim.setArea(right);
			for (const { id, element } of this.#buttons) {
				place(element, buttons[id]);
				element.style.width = element.style.height = `${buttons[id].size}px`;
			}
		}
		return this.#game;
	}

	// Перед каждым кадром игры
	update(runtime) {
		if (!this.isActive)
			this.#release();
		const keys = new Set();
		const { x, y, isMoved } = this.#move;
		if (isMoved) {
			const edge = Math.hypot(x, y) * DIAGONAL;
			if (Math.abs(x) > edge) keys.add(x > 0 ? "KeyD" : "KeyA");
			if (Math.abs(y) > edge) keys.add(y > 0 ? "KeyS" : "KeyW");
		}
		for (const button of this.#buttons) {
			if (button.isHeld || button.isFresh)
				for (const code of button.codes) keys.add(code);
			button.isFresh = false;
		}

		const aim = this.#aim, now = performance.now();
		if (aim.isMoved)
			this.#direction = Math.atan2(aim.y, aim.x);
		const isFiring = aim.isHeld && aim.hasMoved;
		if (now < aim.tapUntil || (aim.isHeld && !aim.hasMoved && now - aim.since > HOLD_TIME))
			keys.add("Space");

		for (const code of this.#keys)
			if (!keys.has(code)) runtime.keys.delete(code);
		for (const code of keys) runtime.keys.add(code);
		this.#keys = keys;

		if (isFiring) {
			const ghost = runtime.objects.Ghost.getFirstInstance();
			const view = runtime.layout.view(ghost.layer);
			runtime.pointer = { x: ghost.x - view.x + Math.cos(this.#direction) * AIM_REACH, y: ghost.y - view.y + Math.sin(this.#direction) * AIM_REACH };
			runtime.buttons.add(0);
		} else if (this.#isFiring)
			runtime.buttons.delete(0);
		this.#isFiring = isFiring;
	}

	showSound(isSilent) {
		this.#buttons.find(b => b.id === "sound").element.classList.toggle("silent", isSilent);
	}
}
