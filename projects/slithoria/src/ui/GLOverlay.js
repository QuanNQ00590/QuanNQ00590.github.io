const vs = `#version 300 es
layout(location=0) in vec2 corner;layout(location=1) in vec4 box;layout(location=2) in vec4 region;
uniform vec2 viewport;out vec2 uv;void main(){vec2 p=box.xy+corner*box.zw;gl_Position=vec4(p.x/viewport.x*2.-1.,1.-p.y/viewport.y*2.,0.,1.);uv=region.xy+corner*region.zw;}`;
const fs = `#version 300 es
precision mediump float;in vec2 uv;uniform sampler2D art;out vec4 color;void main(){color=texture(art,uv);}`;
export class GLOverlay {
    program;
    vao;
    quad;
    buffer;
    texture;
    labelTexture;
    viewport;
    owned = [];
    w = 0;
    h = 0;
    revision = -1;
    labelRevision = -1;
    dead = false;
    data = new Float32Array(8 * 64);
    backgroundTexture;
    lightTexture;
    backgroundRevision = -1;
    backgroundW = 0;
    backgroundH = 0;
    lightAtlas;
    brandTexture;
    brandAtlas;
    sceneryTexture;
    sceneryAtlas;
    gl;
    constructor(gl) {
        this.gl = gl;
        const own = (kind, value) => { if (!value)
            throw Error('Cannot allocate UI ' + kind); this.owned.push({ kind, value }); return value; };
        try {
            const shader = (type, source) => { const s = gl.createShader(type); if (!s)
                throw Error('Cannot allocate UI shader'); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
                const e = gl.getShaderInfoLog(s);
                gl.deleteShader(s);
                throw Error(e ?? 'UI shader');
            } return s; };
            this.program = own('program', gl.createProgram());
            for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
                const s = shader(type, code);
                gl.attachShader(this.program, s);
                gl.deleteShader(s);
            }
            gl.linkProgram(this.program);
            if (!gl.getProgramParameter(this.program, gl.LINK_STATUS))
                throw Error('UI program');
            this.viewport = gl.getUniformLocation(this.program, 'viewport');
            this.vao = own('vao', gl.createVertexArray());
            gl.bindVertexArray(this.vao);
            this.quad = own('buffer', gl.createBuffer());
            gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            this.buffer = own('buffer', gl.createBuffer());
            gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
            gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
            for (let i = 1; i <= 2; i++) {
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16);
                gl.vertexAttribDivisor(i, 1);
            }
            const texture = () => { const t = own('texture', gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
            this.texture = texture();
            this.labelTexture = texture();
            this.backgroundTexture = texture();
            this.lightTexture = texture();
            this.brandTexture = texture();
            this.sceneryTexture = texture();
        }
        catch (error) {
            this.destroy();
            throw error;
        }
    }
    upload(t, canvas, allocate) { const g = this.gl; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (allocate)
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, canvas);
    else
        g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, canvas); }
    draw(canvas, revision, width, height, labels, labelRevision, quads, menu) {
        if (this.dead)
            return;
        const g = this.gl;
        g.activeTexture(g.TEXTURE0);
        g.enable(g.BLEND);
        g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
        g.bindVertexArray(this.vao);
        g.useProgram(this.program);
        g.uniform2f(this.viewport, width, height);
        if (menu) {
            const bg = menu.background;
            if (menu.revision !== this.backgroundRevision) {
                this.upload(this.backgroundTexture, bg, bg.width !== this.backgroundW || bg.height !== this.backgroundH);
                this.backgroundW = bg.width;
                this.backgroundH = bg.height;
                this.backgroundRevision = menu.revision;
            }
            const box = menu.backgroundBox ?? { x: 0, y: 0, w: width, h: height };
            this.data.set([box.x, box.y, box.w, box.h, 0, 0, 1, 1]);
            g.bindTexture(g.TEXTURE_2D, this.backgroundTexture);
            g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
            g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, 8);
            g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1);
            if (menu.scenery) {
                if (this.sceneryAtlas !== menu.scenery.atlas) {
                    this.upload(this.sceneryTexture, menu.scenery.atlas, true);
                    this.sceneryAtlas = menu.scenery.atlas;
                }
                this.drawScenery(menu.scenery.mid);
            }
            // Only a few hundred vertex bytes move each frame; the glow atlas uploads once.
            if (menu.quads.length) {
                if (this.lightAtlas !== menu.atlas) {
                    this.upload(this.lightTexture, menu.atlas, true);
                    this.lightAtlas = menu.atlas;
                }
                this.data.set(menu.quads);
                g.bindTexture(g.TEXTURE_2D, this.lightTexture);
                g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
                g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, menu.quads.length);
                g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, menu.quads.length / 8);
            }
            if (menu.brand?.quads.length) {
                if (this.brandAtlas !== menu.brand.atlas) {
                    this.upload(this.brandTexture, menu.brand.atlas, true);
                    this.brandAtlas = menu.brand.atlas;
                }
                this.data.set(menu.brand.quads);
                g.bindTexture(g.TEXTURE_2D, this.brandTexture);
                g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
                g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, menu.brand.quads.length);
                g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, menu.brand.quads.length / 8);
            }
            // Nearest foliage sits in front of the grounded character, but beneath all controls.
            if (menu.scenery)
                this.drawScenery(menu.scenery.front);
        }
        if (labelRevision !== this.labelRevision) {
            this.upload(this.labelTexture, labels, this.labelRevision < 0);
            this.labelRevision = labelRevision;
        }
        // Names and joystick use tiny atlas quads; moving them never rerasterizes the HUD.
        if (quads.length) {
            this.data.set(quads);
            g.bindTexture(g.TEXTURE_2D, this.labelTexture);
            g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
            g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, quads.length);
            g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, quads.length / 8);
        }
        if (revision !== this.revision) {
            const resize = canvas.width !== this.w || canvas.height !== this.h;
            this.upload(this.texture, canvas, resize);
            this.w = canvas.width;
            this.h = canvas.height;
            this.revision = revision;
        }
        this.data.set([0, 0, width, height, 0, 0, 1, 1]);
        g.bindTexture(g.TEXTURE_2D, this.texture);
        g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
        g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, 8);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    drawScenery(quads) { if (!quads.length)
        return; const g = this.gl; this.data.set(quads); g.bindTexture(g.TEXTURE_2D, this.sceneryTexture); g.bindBuffer(g.ARRAY_BUFFER, this.buffer); g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, quads.length); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, quads.length / 8); }
    destroy() { if (this.dead)
        return; this.dead = true; const g = this.gl; for (const { kind, value } of this.owned) {
        if (kind === 'program')
            g.deleteProgram(value);
        else if (kind === 'vao')
            g.deleteVertexArray(value);
        else if (kind === 'buffer')
            g.deleteBuffer(value);
        else
            g.deleteTexture(value);
    } this.owned = []; }
}
