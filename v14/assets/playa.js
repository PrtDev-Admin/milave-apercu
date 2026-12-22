(function () {
	var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
	var playa = document.querySelector('.playa');
	if (!playa) return;
	var real = playa.classList.contains('real'), tumbonas = real || playa.classList.contains('tumbonas'), mundo = playa.querySelector('.mundo');
	function q(s, d) { return Array.prototype.slice.call((d || document).querySelectorAll(s)); }
	function suave(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
	function corre(ms, f, fin) {
		var t0 = performance.now();
		(function paso(t) { var p = Math.min(1, Math.max(0, (t - t0) / ms)); f(p); if (p < 1) requestAnimationFrame(paso); else if (fin) fin(); })(t0);
	}

	/* ---------- Agua (WebGL) ---------- */
	var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
	var FRAG = [
		'precision highp float;uniform vec2 R;uniform float T,F,W,U,D;uniform int M;',
		'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
		'vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+7.1));}',
		'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
		'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.3;a*=.5;}return s;}',
		/* burbujas: distancia suave al centro de la burbuja mas cercana */
		'float celda(vec2 p){vec2 g=floor(p),f=fract(p);float s=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));vec2 r=h2(g+o);r=.5+.40*sin(T*.5+6.283*r);vec2 e=o+r-f;float k=.75+.6*h1(g+o+3.7);s+=exp(-13.*length(e)/k);}return -log(s)/13.;}',
		'float espuma(vec2 p,float dens){vec2 w=vec2(fbm(p*.9+T*.05),fbm(p*.9+11.-T*.04))-.5;p+=w*1.5;float a=celda(p),b=celda(p*2.3+4.),c=celda(p*5.1+9.);float r=mix(.66,.02,dens);float f=smoothstep(r,r+.16,a);f*=mix(smoothstep(r*.55,r*.55+.22,b),1.,dens*dens);f=max(f,smoothstep(r*1.02,r*1.02+.2,b)*.6);f*=.72+.28*smoothstep(.05,.35,c);return clamp(f,0.,1.);}',
		'float cresta(vec2 p){return 1.-abs(2.*n2(p)-1.);}',
		'float luz(vec2 p){vec2 w=vec2(fbm(p*1.3+T*.12),fbm(p*1.3-T*.1+9.));float a=cresta(p*2.6+w*2.4+T*.16),b=cresta(p*3.4-w*2.1-T*.13+4.);return pow(a*b,5.);}',
		'void main(){vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec2 p=px/U;float y=p.y;vec3 col;float a,f=0.;',
		'vec2 lp=p*vec2(1.,1.12);lp+=.09*vec2(fbm(p*3.+T*.1),fbm(p*3.-T*.08+5.));',
		'float onda=.10*(n2(vec2(p.x*1.5,T*.07))-.5)+.045*(n2(vec2(p.x*4.3+3.,T*.13))-.5)+.014*(n2(vec2(p.x*15.,T*.3))-.5);',
		'if(M==0){',
		' float ph=fract(T/9.),sube=smoothstep(0.,.34,ph)*(1.-smoothstep(.40,1.,ph));',
		' float fr=F+W*sube+onda*(.6+.6*sube),d=fr-y;',
		' float mx=F+W+onda*1.2,moj=ph<.37?mix(.55,1.,ph/.37):mix(1.,.55,(ph-.37)/.63);',
		' float lim=max(fr,mix(F+W*.55,F+W,moj)+onda);float mo=smoothstep(0.,.03,lim-y)*(.30+.12*moj);',
		' float k=smoothstep(.02,.62,d);col=mix(vec3(.66,.83,.76),vec3(.13,.66,.69),smoothstep(0.,.32,d));col=mix(col,vec3(.02,.37,.50),k);',
		' a=mix(.10,.95,smoothstep(0.,.36,d))*smoothstep(-.8/U,.8/U,d);',
		' float c=luz(p*1.9);col+=vec3(1.,1.,.9)*c*mix(.75,.30,k);a=max(a,c*.4*smoothstep(-.8/U,.8/U,d));',
		' col*=.93+.14*fbm(p*vec2(3.,8.)+T*.08);',
		' float man=fbm(p*vec2(3.2,4.5)+vec2(T*.03,0.));float dn=.95*exp(-d/.035)+.62*exp(-d/.15)*smoothstep(.30,.62,man)+.34*exp(-d/.40)*smoothstep(.42,.70,man);',
		' f=espuma(p*vec2(8.5,10.),clamp(dn,0.,1.))*smoothstep(.04,.30,dn)*smoothstep(-.8/U,.8/U,d)*.92;',
		' f=max(f,smoothstep(.0,.004,d)*exp(-d/.010)*(.75+.5*n2(p*60.)));',
		/* rompiente que llega */
		' float q=fract(T/9.+.42),pos=mix(.60,.05,smoothstep(0.,.62,q)),db=d-pos-.03*sin(p.x*3.+T*.2),vi=smoothstep(0.,.12,q)*(1.-smoothstep(.56,.66,q));',
		' float cr=exp(-pow(db/.020,2.));f=max(f,vi*cr*(.55+.6*n2(p*vec2(26.,40.)+T)));',
		' float es=step(0.,db)*exp(-db/.12)*vi;f=max(f,espuma(p*vec2(8.,11.)+5.,clamp(es,0.,1.))*smoothstep(.05,.5,es)*.95);col=mix(col,vec3(.55,.9,.86),vi*exp(-pow((db+.035)/.03,2.))*.5);',
		' f=clamp(f,0.,1.);vec3 mc=vec3(.30,.18,.08);float sm=mo*(1.-a);float so=smoothstep(-.012,0.,d)*(1.-smoothstep(-.8/U,.8/U,d))*.25;',
		' vec3 out3=mc*(sm+so)+col*a;float oa=clamp(a+sm+so,0.,1.);out3=mix(out3,vec3(1.,.99,.96)*.98,f*.93);oa=mix(oa,1.,f*.93);gl_FragColor=vec4(out3,oa);',
		'}else{',
		' float ye=D>0.?y:R.y/U-y;float d1=F+W+onda*2.2-ye,d2=ye-(F-W-onda*1.7),d=min(d1,d2);',
		' float k=smoothstep(.0,W*.9,d);col=mix(vec3(.42,.82,.79),vec3(.05,.52,.61),k);a=mix(.35,1.,smoothstep(0.,.10,d))*smoothstep(-.8/U,.8/U,d);',
		' vec2 m=vec2(p.x,ye-F*.75);col+=vec3(1.,1.,.92)*luz(m*2.1)*.55;col*=.86+.3*fbm(m*vec2(7.,2.2));',
		' float mn=fbm(m*vec2(3.,5.));float g1=exp(-max(d1,0.)/.07)+.75*exp(-max(d1,0.)/.22)*smoothstep(.25,.6,mn),g2=.9*exp(-max(d2,0.)/.05)+.7*exp(-max(d2,0.)/.28)*smoothstep(.3,.6,mn),g=clamp(max(g1,g2),0.,1.);',
		' f=espuma(m*vec2(8.,10.),g)*smoothstep(.04,.3,g);f=max(f,exp(-max(d,0.)/.014)*.95);f*=step(0.,d);',
		' f=clamp(f,0.,1.);gl_FragColor=vec4(mix(col*a,vec3(1.,.99,.97),f*.95),mix(a,1.,f*.95));',
		'}}'
	].join('\n');
	function agua(cv) {
		var gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
		if (!gl) return null;
		function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; }
		var v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG), P = gl.createProgram();
		if (!v || !f) return null;
		gl.attachShader(P, v); gl.attachShader(P, f); gl.linkProgram(P); gl.useProgram(P);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		var l = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
		var u = {}; 'R T F W U D M'.split(' ').forEach(function (n) { u[n] = gl.getUniformLocation(P, n); });
		return function (o) {
			var e = o.escala || 1, w = Math.round(cv.clientWidth * e), h = Math.round(cv.clientHeight * e);
			if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
			gl.uniform2f(u.R, w, h); gl.uniform1f(u.T, o.t); gl.uniform1f(u.F, o.f); gl.uniform1f(u.W, o.w); gl.uniform1f(u.U, o.u * e); gl.uniform1f(u.D, o.d || 1); gl.uniform1i(u.M, o.m);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		};
	}

	/* ---------- Mar en la orilla ---------- */
	var visible = true, abierto = false;
	new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(playa);
	var mar = playa.querySelector('.mar'), pinta = mar && agua(mar), escala = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.6);
	var lentos = 0, previo = 0;
	/* La ola se detiene siempre antes de la prenda más alta: 0.095 es la ondulación máxima del borde. */
	var tope = 0;
	function mideTope() {
		var r = mar.getBoundingClientRect().top;
		tope = Math.min.apply(null, q('.pieza', playa).map(function (b) { return b.getBoundingClientRect().top; })) - r;
	}
	if (pinta) { mideTope(); addEventListener('resize', mideTope); addEventListener('load', mideTope); }
	function orilla(t) {
		var u = Math.max(560, Math.min(innerWidth, 1000) * 0.8), alto = mar.clientHeight / u;
		var alcance = Math.max(0.02, Math.min(alto * 0.56, tope / u - 0.095 - 0.045));
		pinta({ m: 0, t: t, u: u, f: alcance * 0.64, w: alcance * 0.36, escala: escala });
	}
	function vida(ms) {
		if (visible && !abierto && !document.hidden) {
			if (pinta) {
				orilla(ms / 1000 + 2.6);
				if (previo && ms - previo > 45 && ms - previo < 400) { if (++lentos > 25 && escala > 0.5) { escala *= 0.75; lentos = 0; } } else if (lentos > 0) lentos -= 0.2;
			}
		}
		previo = ms;
		if (!quieto) requestAnimationFrame(vida);
	}
	if (quieto) { if (pinta) { orilla(4.2); addEventListener('resize', function () { orilla(4.2); }); } } else requestAnimationFrame(vida);

	/* La escena respira con el puntero. */
	if (!quieto && matchMedia('(hover: hover)').matches) {
		var mxx = 0, myy = 0, x = 0, y = 0;
		playa.addEventListener('pointermove', function (e) { mxx = e.clientX / innerWidth - 0.5; myy = e.clientY / innerHeight - 0.5; }, { passive: true });
		(function mece() {
			x += (mxx - x) * 0.05; y += (myy - y) * 0.05;
			if (visible && !abierto) { playa.style.setProperty('--mx', x.toFixed(4)); playa.style.setProperty('--my', y.toFixed(4)); }
			requestAnimationFrame(mece);
		})();
	}

	/* Al pasar por encima, la prenda se levanta de la arena. */
	q('.pieza', playa).forEach(function (b) {
		function par(si) { q('.pieza[data-m="' + b.dataset.m + '"]', playa).forEach(function (h) { var c = h.className.match(/pos-[a-z-]+/)[0]; q('.' + c, playa).forEach(function (n) { n.classList.toggle('sube', si); }); }); }
		b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') par(true); });
		b.addEventListener('pointerleave', function () { if (!abierto) par(false); });
		b.addEventListener('focus', function () { if (!abierto && !b.dataset.vuelve && b.matches(':focus-visible')) par(true); });
		b.addEventListener('blur', function () { if (!abierto) par(false); });
		b.addEventListener('dragstart', function (e) { e.preventDefault(); });
	});

	/* ---------- Visor a pantalla completa ---------- */
	var ola = document.createElement('canvas'), pintaOla = null; ola.className = 'ola'; ola.setAttribute('aria-hidden', 'true');
	function barre(ms, sentido, avance, fin) {
		if (quieto || (!pintaOla && !(pintaOla = agua(ola)))) { corre(quieto ? 1 : 500, avance, fin); return; }
		ola.style.display = 'block';
		var u = Math.max(560, Math.min(innerWidth, 1000) * 0.8), t0 = performance.now() / 1000, alto = innerHeight / u, an = Math.min(0.46, alto * 0.30);
		corre(ms, function (p) {
			var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, c = -an - 0.12 + e * (alto + 2 * an + 0.24);
			pintaOla({ m: 1, t: t0 + p * ms / 1000, u: u, f: c, w: an, d: sentido, escala: innerWidth < 700 ? 1 : 0.8 });
			avance(Math.max(0, Math.min(1, c / alto)));
		}, function () { ola.style.display = 'none'; fin(); });
	}
	function corta(n, p, sentido) { n.style.clipPath = sentido > 0 ? 'inset(0 0 ' + (100 - p * 100) + '% 0)' : 'inset(' + (100 - p * 100) + '% 0 0 0)'; }

	q('.visor').forEach(function (visor) {
		var fotos = q('.foto', visor), cuenta = visor.querySelector('.cuenta b'), i = 0, ocupado = false, pieza = null, clon = null;
		function carga(n) {
			var f = fotos[(n + fotos.length) % fotos.length], im = f.querySelector('img');
			if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute('data-src'); }
			if (real) return im.complete ? Promise.resolve() : new Promise(function (ok) { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); });
			return im.decode ? im.decode().catch(function () {}) : Promise.resolve();
		}
		function encuadra(f) { var im = f.querySelector('img'); im.style.transition = 'none'; im.style.objectPosition = '50% ' + f.dataset.a + '%'; im.offsetWidth; im.style.transition = ''; im.style.objectPosition = '50% ' + f.dataset.b + '%'; }
		function muestra(n) { i = n; cuenta.textContent = i + 1; fotos.forEach(function (f, k) { f.classList.toggle('ve', k === i); f.classList.remove('sobre'); f.style.clipPath = ''; f.setAttribute('aria-hidden', k !== i); }); }
		/* La primera foto de cada modelo se carga antes del toque, para que abra al instante. */
		if (real) setTimeout(function () { carga(0); }, 900);
		function listo() { ocupado = false; carga(i + 1); carga(i - 1); }

		function abre(b) {
			if (abierto) return;
			abierto = ocupado = true; pieza = b; if (real) playa.querySelector('video.oleaje').pause();
			var tela = b.querySelector('.tela img'), r = tela.getBoundingClientRect(), m = b.dataset.m;
			Promise.race([carga(0), new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () {
				visor.classList.remove('dentro'); visor.appendChild(ola); visor.showModal(); visor.offsetWidth; visor.classList.add('telon'); document.documentElement.classList.add('con-visor');
				muestra(0); var f = fotos[0]; encuadra(f);
				var hermanas = q('.pieza[data-m="' + m + '"]', playa); hermanas.forEach(function (h) { h.classList.add('alza'); q('.' + h.className.match(/pos-[a-z-]+/)[0], playa).forEach(function (n) { n.classList.add('sube', 'vacio'); }); });
				clon = new Image(); clon.src = tela.currentSrc || tela.src; clon.className = 'clon'; clon.alt = '';
				clon.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
				var capa = visor.querySelector('.capa'); capa.appendChild(clon); b.classList.add('vuela');
				var esc = Math.min(innerHeight * 0.6 / r.height, innerWidth * 0.7 / r.width, 2.1), dx = innerWidth / 2 - r.left - r.width / 2, dy = innerHeight / 2 - r.top - r.height / 2;
				function vuela(p) { var e = suave(p); clon.style.transform = 'translate(' + dx * e + 'px,' + dy * e + 'px) scale(' + (1 + (esc - 1) * e) + ')'; clon.style.filter = 'drop-shadow(' + 10 * e + 'px ' + 26 * e + 'px ' + 20 * e + 'px rgba(50,28,8,' + 0.45 * e + '))'; }
				function fin() { clon.remove(); f.style.clipPath = ''; f.querySelector('.zoom').style.transform = ''; mundo.style.transition = mundo.style.transform = ''; visor.classList.add('dentro'); listo(); }
				if (tumbonas) {
					/* La foto nace en el cojín y crece hasta llenar la pantalla. */
					var c0 = { t: r.top - 30, r: innerWidth - r.right - 34, b: innerHeight - r.bottom - 30, l: r.left - 34 }, zoom = f.querySelector('.zoom');
					f.style.clipPath = 'inset(50%)';
					corre(quieto ? 1 : real ? 460 : 620, function (p) { vuela(p * 0.62); }, function () {
						var rc = clon.getBoundingClientRect(), k = { t: Math.max(0, rc.top - 24), r: Math.max(0, innerWidth - rc.right - 24), b: Math.max(0, innerHeight - rc.bottom - 24), l: Math.max(0, rc.left - 24) };
						corre(quieto ? 1 : real ? 850 : 1150, function (p) {
							var e = suave(p), z = 1 - e;
							f.style.clipPath = 'inset(' + k.t * z + 'px ' + k.r * z + 'px ' + k.b * z + 'px ' + k.l * z + 'px round ' + 16 * z + 'px)';
							f.style.opacity = Math.min(1, p * 5); zoom.style.transform = 'scale(' + (1 + 0.28 * z) + ')';
						}, function () { f.style.opacity = ''; fin(); });
					});
				} else {
					corta(f, 0, 1);
					corre(quieto ? 1 : 850, vuela);
					setTimeout(function () { barre(1750, 1, function (p) { corta(f, p, 1); capa.style.clipPath = 'inset(' + p * 100 + '% 0 0 0)'; }, function () { capa.style.clipPath = ''; fin(); }); }, quieto ? 0 : 420);
				}
			});
		}
		function pasa(s) {
			if (ocupado) return;
			ocupado = true;
			var n = (i + s + fotos.length) % fotos.length, f = fotos[n], v = fotos[i];
			Promise.race([carga(n), new Promise(function (ok) { setTimeout(ok, 2500); })]).then(function () {
				f.classList.add('ve', 'sobre'); encuadra(f);
				if (real) {
					/* Fundido con un leve paso lateral: la foto entera, sin recortes. */
					f.style.opacity = 0;
					corre(quieto ? 1 : 620, function (p) {
						var e = suave(p);
						f.style.opacity = e; v.style.opacity = 1 - e;
						f.style.transform = 'translateX(' + s * 5 * (1 - e) + 'vw)'; v.style.transform = 'translateX(' + -s * 5 * e + 'vw)';
					}, function () { [f, v].forEach(function (n) { n.style.opacity = n.style.transform = ''; }); muestra(n); listo(); });
				} else if (tumbonas) {
					var a = f.querySelector('.zoom'), b = v.querySelector('.zoom');
					f.style.clipPath = 'inset(0 0 0 100%)';
					corre(quieto ? 1 : 950, function (p) {
						var e = suave(p), z = 1 - e;
						f.style.clipPath = s > 0 ? 'inset(0 0 0 ' + z * 100 + '%)' : 'inset(0 ' + z * 100 + '% 0 0)';
						a.style.transform = 'translateX(' + s * 24 * z + '%)'; b.style.transform = 'translateX(' + -s * 24 * e + '%)';
					}, function () { a.style.transform = b.style.transform = ''; muestra(n); listo(); });
				} else {
					corta(f, 0, s);
					barre(1350, s, function (p) { corta(f, p, s); }, function () { muestra(n); listo(); });
				}
			});
		}
		function cierra() {
			if (ocupado) return;
			ocupado = true; visor.classList.remove('dentro', 'telon');
			var f = fotos[i], hermanas = q('.pieza[data-m="' + pieza.dataset.m + '"]', playa);
			function fin() { visor.close(); document.documentElement.classList.remove('con-visor'); f.style.clipPath = ''; f.style.opacity = ''; hermanas.forEach(function (h) { h.classList.remove('alza', 'vuela'); q('.' + h.className.match(/pos-[a-z-]+/)[0], playa).forEach(function (n) { n.classList.remove('sube', 'vacio'); }); }); abierto = ocupado = false; if (real && !quieto) { var om = playa.querySelector('video.oleaje').play(); if (om && om.catch) om.catch(function () {}); } pieza.dataset.vuelve = 1; pieza.focus({ preventScroll: true }); delete pieza.dataset.vuelve; }
			hermanas.forEach(function (h) { h.classList.remove('vuela'); });
			if (tumbonas) {
				var r = pieza.getBoundingClientRect();
				corre(quieto ? 1 : 850, function (p) { var e = suave(p); f.style.clipPath = 'inset(' + Math.max(0, r.top) * e + 'px ' + Math.max(0, innerWidth - r.right) * e + 'px ' + Math.max(0, innerHeight - r.bottom) * e + 'px ' + Math.max(0, r.left) * e + 'px round ' + 16 * e + 'px)'; f.style.opacity = p > 0.72 ? (1 - p) / 0.28 : 1; }, fin);
			} else barre(1500, -1, function (p) { f.style.clipPath = 'inset(0 0 ' + p * 100 + '% 0)'; }, fin);
		}
		q('.pieza[data-m="' + visor.dataset.m + '"]', playa).forEach(function (b) { b.addEventListener('click', function () { abre(b); }); });
		visor.querySelector('.cerrar').addEventListener('click', cierra);
		q('[data-pasa]', visor).forEach(function (b) { b.addEventListener('click', function () { pasa(+b.dataset.pasa); }); });
		visor.addEventListener('cancel', function (e) { e.preventDefault(); cierra(); });
		visor.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); pasa(1); } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); pasa(-1); } });
		var rueda = 0;
		visor.addEventListener('wheel', function (e) { e.preventDefault(); var ya = performance.now(); if (ya - rueda < 350 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 14) { if (ocupado) rueda = ya; return; } rueda = ya; pasa(e.deltaY + e.deltaX > 0 ? 1 : -1); }, { passive: false });
		var ini = null;
		visor.addEventListener('touchstart', function (e) { ini = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
		visor.addEventListener('touchend', function (e) { if (!ini) return; var dx = e.changedTouches[0].clientX - ini.x, dy = e.changedTouches[0].clientY - ini.y; ini = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 45) return; pasa((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1); }, { passive: true });
		/* En pantallas anchas, el puntero recorre la foto de arriba abajo. */
		if (matchMedia('(hover: hover)').matches && !quieto && !real) visor.addEventListener('pointermove', function (e) { if (ocupado || innerWidth < innerHeight) return; var im = fotos[i].querySelector('img'); im.style.transition = 'object-position .9s cubic-bezier(.2,.7,.2,1)'; im.style.objectPosition = '50% ' + (e.clientY / innerHeight * 100) + '%'; });
	});

	/* Playa real: el mar es un video, vertical en el teléfono y horizontal en pantallas anchas. */
	if (real) {
		var mv = playa.querySelector('video.oleaje'), alta = matchMedia('(max-aspect-ratio: 4/5)');
		if (mv && !quieto) {
			mv.muted = true;
			var anda = function () { if (visible && !abierto && !document.hidden) { var p = mv.play(); if (p && p.catch) p.catch(function () {}); } else mv.pause(); };
			var elige = function () { mv.classList.remove('lista'); mv.src = alta.matches ? mv.dataset.alta : mv.dataset.ancha; anda(); };
			mv.addEventListener('playing', function () { mv.classList.add('lista'); });
			elige();
			if (alta.addEventListener) alta.addEventListener('change', elige);
			new IntersectionObserver(function (e) { visible = e[0].isIntersecting; anda(); }).observe(playa);
			document.addEventListener('visibilitychange', anda);
			/* Ahorro de batería: el primer toque arranca el mar si el teléfono lo dejó en pausa. */
			playa.addEventListener('touchstart', function () { if (mv.paused) anda(); }, { passive: true });
		}
	}

	/* Tumbonas en el teléfono: puntos que siguen el deslizamiento. */
	var tira = playa.querySelector('.tira'), puntos = q('.puntos i', playa);
	if (tira && puntos.length) tira.addEventListener('scroll', function () { var p = tira.scrollLeft / Math.max(1, tira.scrollWidth - tira.clientWidth); puntos.forEach(function (n, k) { n.classList.toggle('ve', k === Math.round(p * (puntos.length - 1))); }); }, { passive: true });
})();
