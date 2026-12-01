import { CONFIG, angleDelta } from "../simulation/World.js";
import { imageAsset } from "../art/AssetLoader.js";
import { VisualBody } from "./VisualBody.js";
import { FoodBatches, spriteRadius, visibleSprite } from "./FoodBatches.js";
export const SKIN_TEXTURE_LIMIT = 256;
const vertex = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 instance;
layout(location=2) in float height;
uniform vec4 camera; uniform vec4 rect; uniform vec2 pivot;
out vec2 uv;
void main(){float c=cos(instance.z),s=sin(instance.z);vec2 p=(corner+.5-pivot)*vec2(instance.w,height);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+instance.xy;vec2 clip=(p-camera.xy)/camera.zw*2.;gl_Position=vec4(clip.x,-clip.y,0,1);uv=rect.xy+(corner+.5)*rect.zw;}`;
const fragment = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D art;uniform float glow;out vec4 color;
void main(){color=texture(art,uv);color.rgb=mix(color.rgb,vec3(1.,.93,.67),glow*.16);}`;
const floorVertex = `#version 300 es
layout(location=0) in vec2 corner;uniform vec4 camera;out vec2 world;
void main(){gl_Position=vec4(corner*2.,0,1);world=camera.xy+vec2(corner.x,-corner.y)*camera.zw;}`;
const floorFragment = `#version 300 es
precision highp float;in vec2 world;uniform sampler2D art;out vec4 color;
void main(){vec3 base=texture(art,world/700.).rgb;float edge=max(abs(world.x),abs(world.y));float boundary=smoothstep(${CONFIG.arenaHalf - 10}.,${CONFIG.arenaHalf}.,edge);base=mix(base,vec3(.04,.24,.27),boundary*.75);float stripe=step(${CONFIG.arenaHalf - 8}.,edge)*step(edge,${CONFIG.arenaHalf - 1}.);base=mix(base,vec3(1.,.6,.35),stripe*.85);color=vec4(base,1.);}`;
const ribbonVertex = `#version 300 es
layout(location=0) in vec4 vertex;uniform vec4 camera;out vec2 uv;
void main(){vec2 p=(vertex.xy-camera.xy)/camera.zw*2.;gl_Position=vec4(p.x,-p.y,0,1);uv=vertex.zw;}`;
const ribbonFragment = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D art;uniform vec4 rect;out vec4 color;
void main(){vec2 st=vec2(.25+fract(uv.x)*.5,uv.y);color=texture(art,rect.xy+st*rect.zw);}`;
export class Renderer {
    gl;
    canvas;
    cameraX = 0;
    cameraY = 0;
    zoom = 1;
    zoomScale = 1;
    width = 1;
    height = 1;
    drawCalls = 0;
    instances = 0;
    skin = 0;
    mode = 'beads';
    vertices = 0;
    program;
    floor;
    vao;
    buffer;
    quad;
    sprites = new Map();
    terrain;
    points = new Float32Array(32768);
    data = new Float32Array(81920);
    cameraUniform;
    floorCameraUniform;
    rectUniform;
    pivotUniform;
    glowUniform;
    ribbon;
    foodBatches = new FoodBatches();
    left = 0;
    right = 0;
    top = 0;
    bottom = 0;
    visualBody = new VisualBody();
    foodSprites = [];
    metadata = [];
    textures = new Map();
    skinLoads = new Map();
    warmQueue = [];
    warmTimer;
    warming = false;
    failedSkins = new Map();
    disposed = false;
    ownedTextures = new Set();
    buffers = new Set();
    vaos = new Set();
    programs = new Set();
    constructor(canvas) {
        this.canvas = canvas;
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'default' });
        if (!gl)
            throw new Error('WebGL2 unavailable');
        this.gl = gl;
        try {
            this.program = this.compile(vertex, fragment);
            this.floor = this.compile(floorVertex, floorFragment);
            this.vao = this.allocated(gl.createVertexArray(), 'Vertex array');
            this.vaos.add(this.vao);
            gl.bindVertexArray(this.vao);
            this.quad = this.allocated(gl.createBuffer(), 'Buffer');
            this.buffers.add(this.quad);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            this.buffer = this.allocated(gl.createBuffer(), 'Buffer');
            this.buffers.add(this.buffer);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
            gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
            gl.enableVertexAttribArray(1);
            gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0);
            gl.vertexAttribDivisor(1, 1);
            gl.enableVertexAttribArray(2);
            gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
            gl.vertexAttribDivisor(2, 1);
            this.cameraUniform = gl.getUniformLocation(this.program, 'camera');
            this.rectUniform = gl.getUniformLocation(this.program, 'rect');
            this.glowUniform = gl.getUniformLocation(this.program, 'glow');
            this.floorCameraUniform = gl.getUniformLocation(this.floor, 'camera');
            this.pivotUniform = gl.getUniformLocation(this.program, 'pivot');
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.viewport(0, 0, canvas.width, canvas.height);
            this.assertGPU();
        }
        catch (error) {
            this.destroy();
            throw error;
        }
    }
    compile(vs, fs) {
        const gl = this.gl;
        const p = this.allocated(gl.createProgram(), 'Program');
        try {
            for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
                const s = this.allocated(gl.createShader(type), 'Shader');
                try {
                    gl.shaderSource(s, source);
                    gl.compileShader(s);
                    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
                        throw new Error(gl.getShaderInfoLog(s) ?? 'Shader failed');
                    gl.attachShader(p, s);
                }
                finally {
                    gl.deleteShader(s);
                }
            }
            gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS))
                throw new Error(gl.getProgramInfoLog(p) ?? 'WebGL link failed');
            this.programs.add(p);
            return p;
        }
        catch (error) {
            gl.deleteProgram(p);
            throw error;
        }
    }
    async texture(file, repeat = false) {
        const img = await imageAsset(`./assets/${file}`);
        this.assertLive();
        // Small arena sprites do not need full-size UI textures. Keep the original
        // artwork for previews while bounding the forty-skin habitat's GPU memory.
        let source = img;
        if (!repeat && Math.max(img.naturalWidth, img.naturalHeight) > SKIN_TEXTURE_LIMIT) {
            const scale = SKIN_TEXTURE_LIMIT / Math.max(img.naturalWidth, img.naturalHeight), canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
            const context = canvas.getContext('2d');
            if (context) {
                context.imageSmoothingEnabled = true;
                context.imageSmoothingQuality = 'high';
                context.drawImage(img, 0, 0, canvas.width, canvas.height);
                source = canvas;
            }
        }
        const gl = this.gl, t = this.allocated(gl.createTexture(), 'Texture');
        this.ownedTextures.add(t);
        gl.activeTexture(gl.TEXTURE0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.bindTexture(gl.TEXTURE_2D, t);
        try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
            this.assertLive();
            this.assertGPU();
            return t;
        }
        catch (error) {
            gl.deleteTexture(t);
            this.ownedTextures.delete(t);
            throw error;
        }
    }
    async load(metadata, skinIds = [0, 7, 18, 37]) {
        this.assertLive();
        this.metadata = metadata;
        this.terrain = await this.texture('arena.png', true);
        await Promise.all([...metadata.filter(m => m.kind === 'food' || m.kind === 'boost').map(m => this.loadSprite(m)), ...[...new Set([0, ...skinIds])].map(id => this.loadSkin(id))]);
        this.assertLive();
        for (let i = 0; i < 8; i++)
            this.foodSprites[i] = this.sprites.get(`food-${i}`);
        this.foodSprites[48] = this.sprites.get('boost-0');
        for (let id = 0; id < 40; id++)
            this.foodSprites[8 + id] ??= this.foodSprites[8];
    }
    /** Finish the cast during the loading screen; a restart can choose any skin. */
    async loadSkinsGradually(ids) {
        for (const id of ids) {
            this.assertLive();
            if (!this.skinLoads.has(id))
                await new Promise(resolve => setTimeout(resolve, 40));
            this.assertLive();
            await this.loadSkin(id);
        }
    }
    /** One skin per idle interval, never a forty-texture burst on the play frame. */
    warmSkins(ids) {
        if (this.disposed)
            return;
        for (const id of ids)
            if (!this.skinLoads.has(id) && !this.warmQueue.includes(id) && Date.now() >= (this.failedSkins.get(id) ?? 0))
                this.warmQueue.push(id);
        this.warmNextSkin();
    }
    warmNextSkin() {
        if (this.disposed || this.warming || this.warmTimer !== undefined || !this.warmQueue.length)
            return;
        this.warmTimer = setTimeout(() => {
            this.warmTimer = undefined;
            if (this.disposed)
                return;
            this.warming = true;
            const id = this.warmQueue.shift();
            void this.loadSkin(id).catch(() => { this.failedSkins.set(id, Date.now() + 10000); }).finally(() => { this.warming = false; this.warmNextSkin(); });
        }, 40);
    }
    async loadSprite(m) {
        this.assertLive();
        let pending = this.textures.get(m.file);
        if (!pending) {
            pending = this.texture(m.file).catch(error => { if (this.textures.get(m.file) === pending)
                this.textures.delete(m.file); throw error; });
            this.textures.set(m.file, pending);
        }
        const sprite = { texture: await pending, rect: m.rect, pivot: [(m.pivot[0] - m.pixels[0]) / m.pixels[2], (m.pivot[1] - m.pixels[1]) / m.pixels[3]], height: m.worldHeight ?? (m.kind === 'head' ? 48 : 42), aspect: m.pixels[2] / m.pixels[3], radius: 0 };
        sprite.radius = spriteRadius(sprite.height * sprite.aspect, sprite.height, sprite.pivot);
        this.assertLive();
        this.sprites.set(`${m.kind}-${m.id}`, sprite);
        if (m.kind === 'loot')
            this.foodSprites[8 + m.id] = sprite;
    }
    loadSkin(id) {
        if (this.disposed || this.gl.isContextLost())
            return Promise.reject(new Error('Renderer unavailable'));
        let pending = this.skinLoads.get(id);
        if (pending)
            return pending;
        const metadata = this.metadata.filter(m => m.id === id && (m.kind === 'head' || m.kind === 'body' || m.kind === 'loot'));
        if (!metadata.some(m => m.kind === 'head') || !metadata.some(m => m.kind === 'body'))
            return Promise.reject(new Error('Unknown skin'));
        pending = Promise.all(metadata.map(m => this.loadSprite(m))).then(() => { }).catch(error => { if (this.skinLoads.get(id) === pending)
            this.skinLoads.delete(id); throw error; });
        this.skinLoads.set(id, pending);
        return pending;
    }
    resize() {
        this.width = this.canvas.clientWidth;
        this.height = this.canvas.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(this.width * dpr), h = Math.round(this.height * dpr);
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w;
            this.canvas.height = h;
            this.gl.viewport(0, 0, w, h);
        }
        this.zoom = Math.max(.65, Math.min(1.65, Math.min(this.width / 850, this.height / 580))) * this.zoomScale;
    }
    headScreen(snake) { return { x: this.width * .5 + (snake.x - this.cameraX) * this.zoom, y: this.height * .5 + (snake.y - this.cameraY) * this.zoom }; }
    render(snakes, alpha, follow = true, food) {
        const gl = this.gl, player = snakes[0];
        gl.activeTexture(gl.TEXTURE0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this.resize();
        this.drawCalls = 0;
        this.instances = 0;
        this.vertices = 4;
        const lag = player.lastTravel * (1 - alpha);
        player.path.sample(this.points, 1, 0, lag);
        if (follow) {
            this.cameraX = this.points[0];
            this.cameraY = this.points[1];
        }
        this.left = this.cameraX - this.width / this.zoom / 2;
        this.right = this.cameraX + this.width / this.zoom / 2;
        this.top = this.cameraY - this.height / this.zoom / 2;
        this.bottom = this.cameraY + this.height / this.zoom / 2;
        gl.bindVertexArray(this.vao);
        gl.useProgram(this.floor);
        gl.uniform4f(this.floorCameraUniform, this.cameraX, this.cameraY, this.width / this.zoom, this.height / this.zoom);
        gl.bindTexture(gl.TEXTURE_2D, this.terrain);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        this.drawCalls++;
        gl.useProgram(this.program);
        gl.uniform4f(this.cameraUniform, this.cameraX, this.cameraY, this.width / this.zoom, this.height / this.zoom);
        if (food)
            this.drawFood(food, alpha);
        for (const snake of snakes)
            if (snake.alive || snake.skin < 0)
                this.drawSnake(snake, alpha);
    }
    batch(sprite, count, boost) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, sprite.texture);
        gl.uniform4fv(this.rectUniform, sprite.rect);
        gl.uniform1f(this.glowUniform, boost ? 1 : 0);
        gl.uniform2fv(this.pivotUniform, sprite.pivot);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, count * 5);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
        this.drawCalls++;
        this.instances += count;
        this.vertices += count * 4;
    }
    drawFood(food, alpha) {
        const groups = this.foodBatches;
        groups.collect(food, alpha, this.left - 48, this.right + 48, this.top - 48, this.bottom + 48, this.foodSprites);
        for (let style = 0; style < this.foodSprites.length; style++) {
            const sprite = this.foodSprites[style];
            if (!sprite)
                continue;
            let count = 0;
            for (let n = groups.starts[style]; n < groups.starts[style + 1]; n++) {
                const item = groups.order[n], id = groups.ids[item], k = count * 5, height = food.radius[id] * 2 * (style >= 8 && style < 48 ? 1.4 : 1.1) * food.visualScale[id];
                this.data[k] = groups.x[item];
                this.data[k + 1] = groups.y[item];
                this.data[k + 2] = food.angle[id];
                this.data[k + 3] = height * sprite.aspect;
                this.data[k + 4] = height;
                count++;
                if (count * 5 === this.data.length) {
                    this.batch(sprite, count, false);
                    count = 0;
                }
            }
            if (count)
                this.batch(sprite, count, false);
        }
    }
    drawSnake(snake, alpha) {
        const skin = snake.skin < 0 ? this.skin : snake.skin;
        let body = this.sprites.get(`body-${skin}`), head = this.sprites.get(`head-${skin}`);
        if (!body || !head) {
            this.warmSkins([skin]);
            body = this.sprites.get('body-0');
            head = this.sprites.get('head-0');
        }
        if (!body || !head)
            return;
        const scale = (snake.previousRadius + (snake.radius - snake.previousRadius) * alpha) / CONFIG.radius;
        const history = snake.path.headS - snake.path.s[snake.path.start], lag = Math.min(history, snake.lastTravel * (1 - alpha)), length = Math.max(0, Math.min(snake.length, history - lag)), count = this.visualBody.sample(snake.path, length, CONFIG.bodySpacing, lag);
        this.points = this.visualBody.points;
        if (count * 5 > this.data.length) {
            this.data = new Float32Array(2 ** Math.ceil(Math.log2(count * 5)));
            this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
            this.gl.bufferData(this.gl.ARRAY_BUFFER, this.data.byteLength, this.gl.DYNAMIC_DRAW);
        }
        let visible = 0;
        for (let n = count - 1; n >= 1; n--) {
            const i = n * 2, tailScale = snake.skin >= 0 ? 1 : Math.max(.48, Math.min(1, (count - n) / 3));
            if (this.mode === 'beads' && !visibleSprite(this.points[i], this.points[i + 1], body.radius * scale, this.left, this.right, this.top, this.bottom))
                continue;
            const k = visible++;
            this.data[k * 5] = this.points[i];
            this.data[k * 5 + 1] = this.points[i + 1];
            this.data[k * 5 + 2] = this.visualBody.angles[n];
            // Keep the tapered end connected when visual segments are spaced farther apart.
            this.data[k * 5 + 3] = body.height * scale * body.aspect * Math.max(.9, tailScale);
            this.data[k * 5 + 4] = body.height * scale * tailScale;
        }
        if (this.mode === 'beads') {
            if (visible)
                this.batch(body, visible, snake.boosting);
        }
        else if (length > 0)
            this.drawRibbon(snake, lag, body, length, scale);
        if (!visibleSprite(this.points[0], this.points[1], head.radius * scale, this.left, this.right, this.top, this.bottom))
            return;
        this.data[0] = this.points[0];
        this.data[1] = this.points[1];
        this.data[2] = snake.previousHeading + angleDelta(snake.previousHeading, snake.heading) * alpha;
        this.data[3] = head.height * scale * head.aspect;
        this.data[4] = head.height * scale;
        this.batch(head, 1, snake.boosting);
    }
    /** The arena uses beads; allocate the alternate diagnostic renderer only when requested. */
    prepareRibbon() {
        if (this.ribbon)
            return this.ribbon;
        this.assertLive();
        const gl = this.gl;
        let program, vao, buffer;
        try {
            const line = new Float64Array(32768), strip = new Float32Array(131072);
            program = this.compile(ribbonVertex, ribbonFragment);
            vao = this.allocated(gl.createVertexArray(), 'Vertex array');
            this.vaos.add(vao);
            gl.bindVertexArray(vao);
            buffer = this.allocated(gl.createBuffer(), 'Buffer');
            this.buffers.add(buffer);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, strip.byteLength, gl.DYNAMIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
            const camera = gl.getUniformLocation(program, 'camera'), rect = gl.getUniformLocation(program, 'rect');
            this.assertGPU();
            return this.ribbon = { program, vao, buffer, line, strip, camera, rect };
        }
        catch (error) {
            if (buffer) {
                gl.deleteBuffer(buffer);
                this.buffers.delete(buffer);
            }
            if (vao) {
                gl.deleteVertexArray(vao);
                this.vaos.delete(vao);
            }
            if (program) {
                gl.deleteProgram(program);
                this.programs.delete(program);
            }
            throw error;
        }
    }
    drawRibbon(snake, lag, body, length = snake.length, scale = snake.radius / CONFIG.radius) {
        const r = this.prepareRibbon(), { line, strip } = r, gl = this.gl, count = snake.path.polyline(line, length, lag);
        let distance = 0;
        for (let n = 0; n < count; n++) {
            const p = Math.max(0, n - 1) * 2, q = Math.min(count - 1, n + 1) * 2, i = n * 2, dx = line[q] - line[p], dy = line[q + 1] - line[p + 1], d = Math.max(1e-9, Math.hypot(dx, dy));
            if (n)
                distance += Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]);
            const width = 21 * scale * Math.max(.35, Math.min(1, (snake.length - distance) / 25));
            for (let side = 0; side < 2; side++) {
                const sign = side ? 1 : -1, k = (n * 2 + side) * 4;
                strip[k] = line[i] - dy / d * width * sign;
                strip[k + 1] = line[i + 1] + dx / d * width * sign;
                strip[k + 2] = (snake.path.headS - lag - distance) / 26;
                strip[k + 3] = side;
            }
        }
        gl.bindVertexArray(r.vao);
        gl.useProgram(r.program);
        gl.uniform4f(r.camera, this.cameraX, this.cameraY, this.width / this.zoom, this.height / this.zoom);
        gl.uniform4fv(r.rect, body.rect);
        gl.bindTexture(gl.TEXTURE_2D, body.texture);
        gl.bindBuffer(gl.ARRAY_BUFFER, r.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, strip, 0, count * 8);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, count * 2);
        this.drawCalls++;
        this.vertices += count * 2;
        gl.bindVertexArray(this.vao);
        gl.useProgram(this.program);
    }
    allocated(resource, kind) { if (!resource)
        throw new Error(`${kind} allocation failed`); return resource; }
    assertGPU() { if (this.gl.getError() !== this.gl.NO_ERROR)
        throw new Error('GPU resource initialization failed'); }
    assertLive() { if (this.disposed || this.gl.isContextLost())
        throw new Error('Renderer unavailable'); }
    destroy() { if (this.disposed)
        return; this.disposed = true; clearTimeout(this.warmTimer); this.warmTimer = undefined; this.warmQueue = []; this.failedSkins.clear(); const gl = this.gl; for (const t of this.ownedTextures)
        gl.deleteTexture(t); for (const b of this.buffers)
        gl.deleteBuffer(b); for (const v of this.vaos)
        gl.deleteVertexArray(v); for (const p of this.programs)
        gl.deleteProgram(p); this.ownedTextures.clear(); this.buffers.clear(); this.vaos.clear(); this.programs.clear(); this.textures.clear(); this.skinLoads.clear(); this.sprites.clear(); this.foodSprites = []; this.metadata = []; this.ribbon = undefined; }
}
