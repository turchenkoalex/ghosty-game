// Звук на Web Audio: громкость в дБ, метки, затухание

const gainOf = db => 10 ** (db / 20);

export class AudioPlayer {
	#context = new AudioContext({ latencyHint: "interactive" });
	#master = this.#context.createGain();
	#buffers = new Map();
	#playing = new Set();
	#last = null;
	#isSilent = false;

	constructor() {
		this.#master.connect(this.#context.destination);
		// Браузер разрешает звук только после нажатия
		const wake = () => { if (!document.hidden && this.#context.state !== "running") this.#context.resume(); };
		for (const name of ["pointerdown", "pointerup", "keydown"]) window.addEventListener(name, wake, true);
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
		if (!buffer || (!loop && this.#context.state !== "running"))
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

	toggle() {
		this.#isSilent = !this.#isSilent;
		this.#master.gain.value = this.#isSilent ? 0 : 1;
	}
}
