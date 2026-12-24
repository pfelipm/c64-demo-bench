/* crt.js — Salida a pantalla: tubo de rayos catódicos en WebGL (con respaldo 2D) */
class Screen {
  constructor(cv) {
    this.cv = cv; this.on = true; this.buf = new Uint32Array(W * H); this.u8 = new Uint8Array(this.buf.buffer);
    const gl = this.gl = cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) { this.c = cv.getContext('2d'); this.t = document.createElement('canvas'); this.t.width = W; this.t.height = H; this.img = new ImageData(new Uint8ClampedArray(this.buf.buffer), W, H); return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D t;uniform float on;uniform vec2 res;
      const vec2 S=vec2(${W}.,${H}.);
      vec3 T(vec2 p){vec3 c=texture2D(t,(floor(p)+.5)/S).rgb;return c*c;}
      vec3 sharp(vec2 p){vec2 q=p-.5,f=fract(q);vec2 k=max(S/res,vec2(.001));f=clamp((f-.5)/k+.5,0.,1.);q=floor(q);
        return mix(mix(T(q),T(q+vec2(1,0)),f.x),mix(T(q+vec2(0,1)),T(q+vec2(1,1)),f.x),f.y);}
      vec3 soft(vec2 p){vec2 q=p-.5,f=fract(q);f.x=smoothstep(.12,.88,f.x);q=floor(q);return mix(T(q),T(q+vec2(1,0)),f.x);}
      void main(){
        if(on<.5){gl_FragColor=vec4(sqrt(sharp(v*S)),1.);return;}
        vec2 c=v*2.-1.;c*=1.+vec2(.018,.026)*c.yx*c.yx;vec2 u=c*.5+.5;
        if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){gl_FragColor=vec4(0,0,0,1);return;}
        vec2 p=u*S;float y=p.y-.5,f=fract(y),r=floor(y);
        vec3 a=soft(vec2(p.x,r+.5)),b=soft(vec2(p.x,r+1.5));
        float vis=smoothstep(1.6,3.,res.y/S.y);
        vec3 w0=exp(-f*f*(6.-3.*a)),w1=exp(-(1.-f)*(1.-f)*(6.-3.*b));
        vec3 beam=(a*w0+b*w1)*1.12, col=mix(mix(a,b,f),beam,vis);
        vec3 g=vec3(0);for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){g+=T(p+vec2(float(i)*2.3,float(j)*1.9))*exp(-float(i*i+j*j)*.35);}
        col+=g*.035;
        float m=mod(gl_FragCoord.x,3.);vec3 mask=m<1.?vec3(1.08,.95,.95):m<2.?vec3(.95,1.08,.95):vec3(.95,.95,1.08);
        col*=mask;col*=1.-.28*dot(c*c,c*c)*.5;
        gl_FragColor=vec4(sqrt(col),1.);}`));
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p); this.p = p;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    this.uOn = gl.getUniformLocation(p, 'on'); this.uRes = gl.getUniformLocation(p, 'res');
  }
  resize() {
    const r = 4 / 3, dpr = window.devicePixelRatio || 1; let w = innerWidth, h = innerHeight; if (w / h > r) w = h * r; else h = w / r;
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.cv.width = Math.min(1920, Math.round(w * dpr)); this.cv.height = Math.round(this.cv.width / r);
  }
  show() {
    const b = this.buf; for (let i = 0; i < b.length; i++) b[i] = PAL32[V[i]];
    const gl = this.gl;
    if (!gl) { this.t.getContext('2d').putImageData(this.img, 0, 0); this.c.imageSmoothingEnabled = false; this.c.drawImage(this.t, 0, 0, this.cv.width, this.cv.height); return; }
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.u8);
    gl.uniform1f(this.uOn, this.on ? 1 : 0); gl.uniform2f(this.uRes, this.cv.width, this.cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
