// Звук на Web Audio: громкость в дБ, метки, затухание

const WAKE_TIME = 1;           // с: звук самого первого нажатия успевает прозвучать, пока включается вывод
const WAKE_EVENTS = ["pointerdown", "mousedown", "pointerup", "click", "touchend", "keydown"];

const gainOf = db => 10 ** (db / 20);

export class AudioPlayer {
	#context = new AudioContext({ latencyHint: "interactive" });
	#master = this.#context.createGain();
	#buffers = new Map();
	#playing = new Set();
	#last = null;
	#isSilent = false;
	#wokeAt = -Infinity;

	constructor() {
		this.#master.connect(this.#context.destination);
		// Браузер разрешает звук только после нажатия
		const wake = () => {
			if (document.hidden || this.#context.state === "running")
				return;
			this.#wokeAt = performance.now();
			this.#context.resume();
		};
		for (const name of WAKE_EVENTS) window.addEventListener(name, wake, true);
		document.addEventListener("visibilitychange", () => document.hidden ? this.#context.suspend() : this.#context.resume());
	}

	// Звук, который браузер не смог прочитать, просто не играет
	async load(name, bytes) {
		try {
			this.#buffers.set(name, await this.#context.decodeAudioData(bytes));
		} catch (error) {
			console.warn(`Звук ${name} не прочитан`, error);
		}
	}

	play(name, { loop, volume, tag }) {
		this.#last = null;
		const buffer = this.#buffers.get(name.toLowerCase());
		// До первого нажатия короткие звуки пропускаются, иначе потом прозвучали бы разом
		const isAwake = this.#context.state === "running" || performance.now() - this.#wokeAt < WAKE_TIME * 1000;
		if (!buffer || (!loop && !isAwake))
			return;
		const source = this.#context.createBufferSource();
		const gain = this.#context.createGain();
		source.buffer = buffer;
		source.loop = loop;
		gain.gain.value = gainOf(volume);
		source.connect(gain).connect(this.#master);
		const sound = { source, gain, tag };
		source.onended = () => {
			gain.disconnect();
			this.#playing.delete(sound);
		};
		source.start();
		this.#playing.add(sound);
		this.#last = sound;
	}

	setRate(rate) {
		if (this.#last)
			this.#last.source.playbackRate.value = rate;
	}

	#tagged(tag) { return [...this.#playing].filter(q => q.tag === tag); }

	stop(tag) {
		for (const { source } of this.#tagged(tag)) source.stop();
	}

	fadeOut(tag, time) {
		const now = this.#context.currentTime;
		for (const { source, gain } of this.#tagged(tag)) {
			gain.gain.setValueAtTime(gain.gain.value, now);
			gain.gain.linearRampToValueAtTime(0, now + time);
			source.stop(now + time);
		}
	}

	get isSilent() { return this.#isSilent; }

	toggle() {
		this.#isSilent = !this.#isSilent;
		this.#master.gain.value = this.#isSilent ? 0 : 1;
	}
}
