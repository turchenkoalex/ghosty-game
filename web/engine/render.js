// Отрисовка на WebGL: спрайты с чёткими пикселями, оттенок и прозрачность; текст рисуется в разрешении экрана

const VERTEX = `
attribute vec2 corner;
uniform vec2 screen, position, size, origin, turn;
varying vec2 uv;
void main() {
	vec2 p = (corner - origin) * size;
	p = vec2(p.x * turn.x - p.y * turn.y, p.x * turn.y + p.y * turn.x) + position;
	uv = corner;
	gl_Position = vec4(p.x / screen.x * 2.0 - 1.0, 1.0 - p.y / screen.y * 2.0, 0.0, 1.0);
}`;
const FRAGMENT = `
precision mediump float;
uniform sampler2D image;
uniform vec4 tint;
varying vec2 uv;
void main() { gl_FragColor = texture2D(image, uv) * tint; }`;
const POINT = 4 / 3;          // пикселей в пункте
// Место строки в долях размера шрифта, подобрано по снимкам Construct
const LINE = { height: 1.03, base: 0.795 };

export class Renderer {
	#textures = new Map();
	#texts = new Map();
	#uniforms = {};
	#pen = document.createElement("canvas").getContext("2d");

	// images: имя кадра → ImageBitmap
	constructor(canvas, runtime, images) {
		this.canvas = canvas;
		this.runtime = runtime;
		this.images = images;
		this.gl = canvas.getContext("webgl", { alpha: false, antialias: false });
		if (!this.gl)
			throw new Error("Браузер не поддерживает WebGL");
		canvas.addEventListener("webglcontextlost", e => e.preventDefault());
		canvas.addEventListener("webglcontextrestored", () => {
			this.#textures.clear();
			this.#texts.clear();
			this.#init();
		});
		this.#init();
	}

	#init() {
		const { gl } = this;
		const program = gl.createProgram();
		for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
			const shader = gl.createShader(type);
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
		}
		gl.linkProgram(program);
		gl.useProgram(program);
		for (const name of ["screen", "position", "size", "origin", "turn", "tint"]) this.#uniforms[name] = gl.getUniformLocation(program, name);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
		const corner = gl.getAttribLocation(program, "corner");
		gl.enableVertexAttribArray(corner);
		gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);      // цвета уже умножены на прозрачность
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	}

	#upload(source, filter, texture = this.gl.createTexture()) {
		const { gl } = this;
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
		for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
		for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, filter);
		return texture;
	}

	draw() {
		const { gl, canvas, runtime } = this;
		const { layout, viewportWidth: width, viewportHeight: height } = runtime;
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clearColor(0, 0, 0, 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.uniform2f(this.#uniforms.screen, width, height);
		for (const layer of layout.layers) {
			if (!layer.isVisible)
				continue;
			if (layer.background) {
				gl.clearColor(...layer.background.slice(0, 3), 1);
				gl.clear(gl.COLOR_BUFFER_BIT);
			}
			const view = layout.view(layer);
			for (const inst of layer.instances) {
				if (!inst.isVisible || inst.opacity === 0 || !inst.width || !inst.height)
					continue;
				const x = inst.x - view.x, y = inst.y - view.y;
				const reach = Math.abs(inst.width) + Math.abs(inst.height);
				if (x + reach < 0 || x - reach > width || y + reach < 0 || y - reach > height)
					continue;
				this.#quad(inst, x, y);
			}
		}
		for (const [inst, { texture }] of this.#texts)
			if (inst.isDestroyed) {
				gl.deleteTexture(texture);
				this.#texts.delete(inst);
			}
	}

	#quad(inst, x, y) {
		const { gl } = this;
		const u = this.#uniforms;
		let { width, height, originX, originY } = inst;
		if (inst.frame) {
			const { image } = inst.frame;
			let texture = this.#textures.get(image);
			if (!texture)
				this.#textures.set(image, texture = this.#upload(this.images.get(image), gl.NEAREST));
			gl.bindTexture(gl.TEXTURE_2D, texture);
		} else {
			if (!inst.shown)
				return;
			// Текст встаёт на целые пиксели экрана, иначе он размывается
			const scale = this.canvas.width / this.runtime.viewportWidth;
			const image = this.#text(inst, scale);
			gl.bindTexture(gl.TEXTURE_2D, image.texture);
			x = Math.round((x - width * originX) * scale) / scale;
			y = Math.round((y - height * originY) * scale) / scale;
			originX = originY = 0;
			width = image.width / scale;
			height = image.height / scale;
		}
		const a = inst.opacity;
		const [r, g, b] = inst.colorRgb;
		gl.uniform4f(u.tint, r * a, g * a, b * a, a);
		gl.uniform2f(u.position, x, y);
		gl.uniform2f(u.size, width, height);
		gl.uniform2f(u.origin, originX, originY);
		gl.uniform2f(u.turn, Math.cos(inst.angle), Math.sin(inst.angle));
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	#text(inst, scale) {
		const key = [inst.text, inst.shown, inst.fontColor, inst.width, inst.height, scale].join("|");
		const cached = this.#texts.get(inst);
		if (cached?.key === key)
			return cached;

		const pen = this.#pen;
		const { family, size, isBold, isItalic, lineHeight, horizontal, vertical } = inst.font;
		pen.canvas.width = Math.max(1, Math.ceil(inst.width * scale));
		pen.canvas.height = Math.max(1, Math.ceil(inst.height * scale));
		pen.scale(scale, scale);
		pen.font = `${isItalic ? "italic " : ""}${isBold ? "bold " : ""}${size * POINT}px "${family}"`;
		pen.fillStyle = `rgb(${inst.fontColor.map(c => Math.round(c * 255)).join()})`;
		const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = pen.measureText("M");
		const step = ascent + descent + lineHeight;
		const lines = wrap(pen, inst.text, inst.width);
		const align = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };
		const em = size * POINT;
		const block = step * (lines.length - 1) + LINE.height * em;
		let y = Math.max(0, (inst.height - block) * align[vertical]) + LINE.base * em;
		for (const { text, start } of lines) {
			// Ширина берётся у строки целиком, чтобы печатающийся текст не ездил
			const x = (inst.width - pen.measureText(text).width) * align[horizontal];
			pen.fillText(text.slice(0, Math.max(0, inst.shown - start)), Math.floor(x * scale) / scale, Math.floor(y * scale) / scale);
			y += step;
		}
		const { width, height } = pen.canvas;
		const image = { key, width, height, texture: this.#upload(pen.canvas, this.gl.LINEAR, cached?.texture) };
		this.#texts.set(inst, image);
		return image;
	}
}

// Перенос по словам. start: номер первого знака строки в исходном тексте
function wrap(pen, text, width) {
	const lines = [];
	let start = 0;
	for (const paragraph of text.split("\n")) {
		let line = "", from = start, at = start;
		for (const word of paragraph.match(/\S+\s*|\s+/g) ?? [""]) {
			if (line && pen.measureText((line + word).trimEnd()).width > width) {
				lines.push({ text: line.trimEnd(), start: from });
				line = "";
				from = at;
			}
			line += word;
			at += word.length;
		}
		lines.push({ text: line.trimEnd(), start: from });
		start += paragraph.length + 1;
	}
	return lines;
}
