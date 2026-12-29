// Ядро: та часть API скриптов Construct 3, которой пользуется игра. Без браузера, работает и в Node.
// Что поддержано в листе событий, перечислено в EVENTS: сборщик сверяется с этим списком

const MAX_DT = 1 / 30;        // как в Construct: после долгого кадра игра замедляется, а не прыгает
const TAU = Math.PI * 2;

export const EVENTS = {
	conditions: ["Keyboard.key-is-down"],
	actions: ["EightDir.simulate-control", "Audio.play-by-name", "Audio.set-playback-rate", "Audio.stop", "Audio.fade-volume", "Audio.set-silent"]
};
export const PLUGINS = ["Sprite", "Text", "Keyboard", "Mouse", "Audio"];
export const BEHAVIORS = ["EightDir", "bound"];

const KEY_CODES = { 13: "Enter", 27: "Escape", 32: "Space", 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown" };
export const keyCode = n => KEY_CODES[n] ?? (n >= 65 && n <= 90 ? "Key" + String.fromCharCode(n) : n >= 48 && n <= 57 ? "Digit" + String.fromCharCode(n) : null);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Emitter {
	#handlers = {};
	addEventListener(name, handler) {
		(this.#handlers[name] ??= new Set()).add(handler);
	}
	removeEventListener(name, handler) {
		this.#handlers[name]?.delete(handler);
	}
	emit(name) {
		return [...this.#handlers[name] ?? []].map(handler => handler({ name }));
	}
}

class Instance {
	#x; #y; #width; #height; #angle; #opacity = 1;
	#children = [];
	#link = null;               // положение относительно родителя
	#isSyncing = false;

	constructor(runtime, type, layer, data) {
		const { world, properties } = data;
		this.runtime = runtime;
		this.objectType = type;
		this.layer = layer;
		this.#x = Number(world.x);
		this.#y = Number(world.y);
		this.#width = world.width;
		this.#height = world.height;
		this.#angle = world.angle;
		this.originX = world.originX;
		this.originY = world.originY;
		this.colorRgb = world.color.slice(0, 3);
		this.opacity = world.color[3];
		this.isVisible = properties["initially-visible"] ?? true;
		this.behaviors = {};
		this.isDestroyed = false;
		this.tags = new Set((data.tags ?? "").split(" ").filter(Boolean));
		layer.instances.push(this);
		type.instances.push(this);
	}

	get x() { return this.#x; }
	set x(v) { this.#x = v; this.#changed(); }
	get y() { return this.#y; }
	set y(v) { this.#y = v; this.#changed(); }
	get width() { return this.#width; }
	set width(v) { this.#width = v; this.#changed(); }
	get height() { return this.#height; }
	set height(v) { this.#height = v; this.#changed(); }
	get angle() { return this.#angle; }
	set angle(v) { this.#angle = ((v % TAU) + TAU) % TAU; this.#changed(); }
	get opacity() { return this.#opacity; }
	set opacity(v) { this.#opacity = clamp(v, 0, 1); }

	setPosition(x, y) { this.#x = x; this.#y = y; this.#changed(); }
	setSize(width, height) { this.#width = width; this.#height = height; this.#changed(); }
	hasTags(...tags) { return tags.every(tag => this.tags.has(tag)); }

	moveToLayer(layer) {
		this.layer.instances.splice(this.layer.instances.indexOf(this), 1);
		this.layer = layer;
		layer.instances.push(this);
	}

	addChild(child) {
		this.#children.push(child);
		child.#link = { parent: this };
		child.#measure();
	}

	#changed() {
		if (this.#link && !this.#isSyncing)
			this.#measure();
		for (const child of this.#children) child.#follow();
	}

	// Запоминает место и размер в долях родителя
	#measure() {
		const { parent } = this.#link;
		const dx = this.#x - parent.#x, dy = this.#y - parent.#y;
		const cos = Math.cos(parent.#angle), sin = Math.sin(parent.#angle);
		const w = parent.#width || 1, h = parent.#height || 1;
		Object.assign(this.#link, { x: (dx * cos + dy * sin) / w, y: (dy * cos - dx * sin) / h, width: this.#width / w, height: this.#height / h, angle: this.#angle - parent.#angle });
	}

	#follow() {
		const { parent, x, y, width, height, angle } = this.#link;
		const cos = Math.cos(parent.#angle), sin = Math.sin(parent.#angle);
		const dx = x * parent.#width, dy = y * parent.#height;
		this.#isSyncing = true;
		this.#angle = parent.#angle + angle;
		this.setSize(width * parent.#width, height * parent.#height);
		this.setPosition(parent.#x + dx * cos - dy * sin, parent.#y + dx * sin + dy * cos);
		this.#isSyncing = false;
	}

	destroy() {
		if (this.isDestroyed)
			return;
		this.isDestroyed = true;
		for (const list of [this.layer.instances, this.objectType.instances]) list.splice(list.indexOf(this), 1);
		if (this.#link)
			this.#link.parent.#children = this.#link.parent.#children.filter(q => q !== this);
		for (const child of [...this.#children]) child.destroy();
		this.dispose?.();
	}

	animate() {}
}

class Sprite extends Instance {
	#animation; #frame; #time = 0; #isPlaying = true;

	constructor(runtime, type, layer, data) {
		super(runtime, type, layer, data);
		this.#animation = type.animation(data.properties["initial-animation"]) ?? type.animations[0];
		this.#frame = clamp(data.properties["initial-frame"], 0, this.#animation.frames.length - 1);
		this.#applyOrigin();
	}

	get frame() { return this.#animation.frames[this.#frame]; }
	get animationName() { return this.#animation.name; }
	get animationFrame() { return this.#frame; }
	set animationFrame(v) {
		const next = clamp(Math.floor(v), 0, this.#animation.frames.length - 1);
		if (next === this.#frame)
			return;
		this.#time = 0;
		this.#show(this.#animation, next);
	}

	setAnimation(name, from = "beginning") {
		const next = this.objectType.animation(name);
		if (!next || (next === this.#animation && this.#isPlaying))
			return;
		this.#isPlaying = true;
		this.#time = 0;
		this.#show(next, from === "beginning" ? 0 : Math.min(this.#frame, next.frames.length - 1));
	}

	// Кадр другого размера сохраняет масштаб, а не размер на экране
	#show(animation, frame) {
		const last = this.frame;
		this.#animation = animation;
		this.#frame = frame;
		const { width, height } = this.frame;
		if (width !== last.width || height !== last.height)
			this.setSize(this.width * width / last.width, this.height * height / last.height);
		this.#applyOrigin();
	}

	#applyOrigin() {
		this.originX = this.frame.originX;
		this.originY = this.frame.originY;
	}

	animate(dt) {
		const { speed, isLooping, frames } = this.#animation;
		if (!this.#isPlaying || !speed)
			return;
		this.#time += dt;
		const length = this.frame.duration / speed;
		if (this.#time < length)
			return;
		this.#time = Math.min(this.#time - length, length);
		if (this.#frame + 1 < frames.length)
			this.#show(this.#animation, this.#frame + 1);
		else if (isLooping)
			this.#show(this.#animation, 0);
		else
			this.#isPlaying = false;
	}
}

class Text extends Instance {
	#text; #typing = null;

	constructor(runtime, type, layer, data) {
		super(runtime, type, layer, data);
		const p = data.properties;
		this.#text = p.text;
		this.fontColor = p.color.slice(0, 3);
		this.font = { family: p.font, size: p.size, isBold: p.bold, isItalic: p.italic, lineHeight: p["line-height"], horizontal: p["horizontal-alignment"], vertical: p["vertical-alignment"] };
	}

	get text() { return this.#text; }
	set text(v) { this.#text = String(v); this.#typing = null; }

	// Сколько знаков уже напечатано
	get shown() { return this.#typing ? Math.floor(this.#text.length * this.#typing.time / this.#typing.length) : this.#text.length; }

	typewriterText(text, length) {
		this.#text = text;
		this.#typing = { time: 0, length };
	}

	animate(dt) {
		if (this.#typing && (this.#typing.time += dt) >= this.#typing.length)
			this.#typing = null;
	}
}

class EightDirection {
	vectorX = 0;
	vectorY = 0;
	controls = new Set();

	constructor(inst, properties) {
		this.inst = inst;
		this.maxSpeed = properties["max-speed"];
		this.acceleration = properties.acceleration;
		this.deceleration = properties.deceleration;
		this.isEnabled = properties.enabled;
	}

	tick(dt) {
		const { controls, inst } = this;
		this.controls = new Set();
		if (!this.isEnabled || dt === 0)
			return;
		this.vectorX = this.#push(this.vectorX, controls.has("right") - controls.has("left"), dt);
		this.vectorY = this.#push(this.vectorY, controls.has("down") - controls.has("up"), dt);
		const speed = Math.hypot(this.vectorX, this.vectorY);
		if (speed === 0)
			return;
		if (speed > this.maxSpeed) {
			this.vectorX *= this.maxSpeed / speed;
			this.vectorY *= this.maxSpeed / speed;
		}
		inst.setPosition(inst.x + this.vectorX * dt, inst.y + this.vectorY * dt);
	}

	#push(v, dir, dt) {
		if (dir === 0)
			return Math.sign(v) * Math.max(0, Math.abs(v) - this.deceleration * dt);
		// Разворот быстрее разгона
		return v + dir * (this.acceleration + (v * dir < 0 ? this.deceleration : 0)) * dt;
	}
}

class BoundToLayout {
	constructor(inst) {
		this.inst = inst;
	}

	tick2() {
		const { inst } = this;
		const { width, height } = inst.runtime.layout;
		const w = Math.abs(inst.width), h = Math.abs(inst.height);
		const x = clamp(inst.x, w * inst.originX, width - w * (1 - inst.originX));
		const y = clamp(inst.y, h * inst.originY, height - h * (1 - inst.originY));
		if (x !== inst.x || y !== inst.y)
			inst.setPosition(x, y);
	}
}

const BEHAVIOR_CLASSES = { EightDir: EightDirection, bound: BoundToLayout };

class ObjectType {
	instances = [];
	template = null;            // первый экземпляр в проекте, с него создаются новые

	constructor(runtime, data) {
		this.runtime = runtime;
		this.name = data.name;
		this.plugin = data["plugin-id"];
		this.behaviorTypes = data.behaviorTypes ?? [];
		this.animations = data.animations?.items ?? [];
	}

	animation(name) {
		return this.animations.find(a => a.name.toLowerCase() === name.toLowerCase());
	}

	getFirstInstance() { return this.instances[0] ?? null; }
	getAllInstances() { return [...this.instances]; }

	spawn(layer, data) {
		const inst = new (this.plugin === "Text" ? Text : Sprite)(this.runtime, this, layer, data);
		for (const { name, behaviorId } of this.behaviorTypes)
			inst.behaviors[name] = new BEHAVIOR_CLASSES[behaviorId](inst, data.behaviors[name].properties);
		return inst;
	}

	createInstance(layer, x, y) {
		if (!this.template)
			throw new Error(`У объекта ${this.name} нет ни одного экземпляра в сценах`);
		return this.spawn(this.runtime.layout.getLayer(layer), { ...this.template, world: { ...this.template.world, x, y } });
	}
}

class Layout extends Emitter {
	layers = [];
	#scroll;

	constructor(runtime, data) {
		super();
		this.runtime = runtime;
		this.data = data;
		this.name = data.name;
		this.width = data.width;
		this.height = data.height;
	}

	get scrollX() { return this.#scroll.x; }
	set scrollX(v) { this.scrollTo(v, this.scrollY); }
	get scrollY() { return this.#scroll.y; }
	set scrollY(v) { this.scrollTo(this.scrollX, v); }
	getLayer(name) { return typeof name === "number" ? this.layers[name] : this.layers.find(l => l.name === name) ?? null; }

	scrollTo(x, y) {
		const w = this.runtime.viewportWidth / 2, h = this.runtime.viewportHeight / 2;
		this.#scroll = { x: clamp(x, w, Math.max(w, this.width - w)), y: clamp(y, h, Math.max(h, this.height - h)) };
	}

	// Левый верхний угол экрана в координатах слоя
	view(layer) {
		return { x: (this.scrollX - this.runtime.viewportWidth / 2) * layer.parallaxX, y: (this.scrollY - this.runtime.viewportHeight / 2) * layer.parallaxY };
	}

	open() {
		this.layers = this.data.layers.map(({ name, parallaxX, parallaxY, isTransparent, backgroundColor, isInitiallyVisible }) =>
			({ name, parallaxX, parallaxY, isVisible: isInitiallyVisible, background: isTransparent ? null : backgroundColor, instances: [] }));
		this.scrollTo(0, 0);
		this.data.layers.forEach((layer, i) => {
			for (const data of layer.instances) this.runtime.objects[data.type].spawn(this.layers[i], data);
		});
	}

	close() {
		for (const layer of this.layers)
			for (const inst of [...layer.instances]) inst.destroy();
	}
}

export class Runtime extends Emitter {
	objects = {};
	layout = null;
	dt = 0;
	gameTime = 0;
	timeScale = 1;
	keys = new Set();
	buttons = new Set();
	pointer = { x: 0, y: 0 };    // на экране игры, без учёта слоёв
	#layouts = [];
	#sheets = {};
	#functions = {};
	#next = null;

	// audio: { play(name, { loop, volume, tag }), setRate(rate), stop(tag), fadeOut(tag, time), toggle() }
	constructor(game, { storage, audio }) {
		super();
		this.viewportWidth = game.viewportWidth;
		this.viewportHeight = game.viewportHeight;
		this.storage = storage;
		this.audio = audio;
		this.keyboard = { isKeyDown: code => this.keys.has(code) };
		this.mouse = {
			isMouseButtonDown: button => this.buttons.has(button),
			getMouseX: layer => this.pointer.x + this.layout.view(this.layout.getLayer(layer)).x,
			getMouseY: layer => this.pointer.y + this.layout.view(this.layout.getLayer(layer)).y
		};
		for (const data of game.objectTypes) this.objects[data.name] = new ObjectType(this, data);
		this.#layouts = game.layouts.map(data => new Layout(this, data));
		for (const { layers } of game.layouts)
			for (const { instances } of layers)
				for (const data of instances) this.objects[data.type].template ??= data;
		for (const sheet of game.eventSheets) {
			this.#sheets[sheet.name] = sheet.events.filter(e => e.eventType === "block");
			for (const e of sheet.events)
				if (e.eventType === "function-block") this.#functions[e.functionName] = e;
		}
	}

	getLayout(name) { return this.#layouts.find(l => l.name === name); }

	async start(name) {
		await Promise.all(this.emit("beforeprojectstart"));
		this.#open(this.getLayout(name) ?? this.#layouts[0]);
	}

	goToLayout(name) {
		const next = this.getLayout(name);
		if (!next)
			throw new Error(`Нет сцены ${name}`);
		this.#next = next;           // смена в конце кадра
	}

	#open(layout) {
		this.layout?.close();
		this.layout = layout;
		layout.open();
		layout.emit("beforelayoutstart");
	}

	callFunction(name, ...values) {
		const f = this.#functions[name];
		if (!f)
			throw new Error(`Нет функции ${name}`);
		const args = Object.fromEntries(f.functionParameters.map((p, i) => [p.name, values[i]]));
		for (const action of f.actions) this.#act(action, args);
	}

	#test({ parameters }) {
		return this.keys.has(keyCode(parameters.key));
	}

	#act({ id, objectClass, behaviorType, parameters: p }, args = {}) {
		const value = text => evaluate(text, args);
		switch (id) {
		case "simulate-control":
			for (const inst of this.objects[objectClass].instances) inst.behaviors[behaviorType].controls.add(p.control);
			break;
		case "play-by-name":
			this.audio.play(value(p["audio-file-name"]), { loop: p.loop === "looping", volume: value(p.volume), tag: value(p["tag-optional"]) });
			break;
		case "set-playback-rate":
			this.audio.setRate(value(p["playback-rate"]));
			break;
		case "stop":
			this.audio.stop(value(p.tag));
			break;
		case "fade-volume":
			this.audio.fadeOut(value(p.tag), value(p.duration));
			break;
		case "set-silent":
			this.audio.toggle();
			break;
		}
	}

	tick(seconds) {
		this.dt = Math.min(seconds, MAX_DT) * this.timeScale;
		this.gameTime += this.dt;
		const behave = step => {
			for (const type of Object.values(this.objects))
				if (type.behaviorTypes.length)
					for (const inst of type.instances)
						for (const b of Object.values(inst.behaviors)) b[step]?.(this.dt);
		};
		behave("tick");
		this.emit("tick");
		for (const { conditions, actions, isOrBlock } of this.#sheets[this.layout.data.eventSheet] ?? [])
			if (isOrBlock ? conditions.some(c => this.#test(c)) : conditions.every(c => this.#test(c)))
				for (const action of actions) this.#act(action);
		if (this.#next) {
			const next = this.#next;
			this.#next = null;
			this.#open(next);
		}
		behave("tick2");
		for (const inst of this.layout.layers.flatMap(l => l.instances)) inst.animate(this.dt);
	}
}

// Выражения листа событий: число, строка в кавычках или имя параметра функции
export function evaluate(text, args) {
	if (typeof text !== "string")
		return text;
	if (/^"[^"]*"$/.test(text))
		return text.slice(1, -1);
	if (text.trim() !== "" && !Number.isNaN(Number(text)))
		return Number(text);
	if (text in args)
		return args[text];
	throw new Error(`Не понимаю выражение: ${text}`);
}
