(function () {
	var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
	function todos(s, f) { Array.prototype.forEach.call(document.querySelectorAll(s), f); }

	// Portada a pantalla completa en el teléfono: versión vertical del video.
	if (innerWidth < innerHeight) todos('.hero video[data-vertical]', function (v) { v.src = v.dataset.vertical; v.poster = v.dataset.portada; });

	// Barra transparente sobre la portada, blanca después.
	var cab = document.querySelector('.cab'), portada = document.querySelector('.hero, .marca, .playa');
	if (cab && portada) new IntersectionObserver(function (e) { cab.classList.toggle('clara', !e[0].isIntersecting); }, { rootMargin: '-90px 0px 0px 0px' }).observe(portada);

	// Galería: al bajar, la pared avanza de lado (solo en pantallas anchas).
	var galeria = document.querySelector('.galeria'), pared = document.querySelector('.pared');
	if (galeria && pared && !quieto && matchMedia('(min-width: 901px)').matches) {
		var pide = false;
		var mide = function () { galeria.style.height = (pared.scrollWidth - innerWidth + innerHeight) + 'px'; mueve(); };
		var mueve = function () {
			pide = false;
			var x = Math.max(0, Math.min(pared.scrollWidth - innerWidth, -galeria.getBoundingClientRect().top));
			pared.style.transform = 'translate3d(' + -x + 'px,0,0)';
		};
		document.documentElement.classList.add('lateral');
		addEventListener('scroll', function () { if (!pide) { pide = true; requestAnimationFrame(mueve); } }, { passive: true });
		addEventListener('resize', mide); addEventListener('load', mide); mide();
		if (document.fonts) document.fonts.ready.then(mide);
	}

	// Espejo: la mitad izquierda sube y la derecha baja (solo en pantallas anchas).
	var espejo = document.querySelector('.espejo');
	if (espejo && !quieto && (espejo.classList.contains('siempre') || matchMedia('(min-width: 901px)').matches)) {
		var esc = espejo.querySelector('.esc');
		var pares = espejo.querySelectorAll('.par').length, espera = false;
		espejo.classList.add('dual');
		espejo.style.setProperty('--n', pares);
		var gira = function () {
			espera = false;
			var c = espejo.getBoundingClientRect();
			var pad = parseFloat(getComputedStyle(espejo).paddingTop), tope = parseFloat(getComputedStyle(esc).top) || 0;
			var p = Math.max(0, Math.min(1, (tope - pad - c.top) / (c.height - pad - esc.offsetHeight))) * (pares - 1);
			var i = Math.floor(p), f = Math.max(0, Math.min(1, (p - i - 0.14) / 0.72));
			espejo.style.setProperty('--p', i + f * f * (3 - 2 * f));
		};
		addEventListener('scroll', function () { if (!espera) { espera = true; requestAnimationFrame(gira); } }, { passive: true });
		addEventListener('resize', gira); gira();
	}

	// Logo de portada: al bajar se encoge y se acomoda en la barra.
	var viaja = document.querySelector('.viaja'), destino = document.querySelector('.cab>a img');
	if (viaja && destino && !quieto) {
		document.documentElement.classList.add('viajero');
		var W, H, fin, turno = false;
		var viajar = function () {
			turno = false;
			var p = Math.max(0, Math.min(1, scrollY / (H - fin.barra)));
			var s = 1 + (fin.w / W - 1) * p, h = viaja.offsetHeight;
			var y0 = H - h / 2 - Math.max(26, H * 0.05);
			cab.classList.toggle('cruza', p > 0.68 && p < 0.99);
			viaja.style.transform = 'translate3d(-50%,' + (y0 + (fin.y - y0) * p - h / 2) + 'px,0) scale(' + s + ')';
		};
		var medir = function () {
			var r = destino.getBoundingClientRect(), b = cab.getBoundingClientRect();
			W = viaja.offsetWidth; H = portada.offsetHeight; fin = { w: r.width, y: r.top + r.height / 2, barra: b.height };
			viajar();
		};
		addEventListener('scroll', function () { if (!turno) { turno = true; requestAnimationFrame(viajar); } }, { passive: true });
		addEventListener('resize', medir); addEventListener('load', medir); medir();
	}

	// Contador de la tira en el teléfono: 1 / 4.
	todos('[data-cuenta]', function (n) {
		var t = document.getElementById(n.dataset.cuenta);
		t.addEventListener('scroll', function () { n.textContent = (Math.round(t.scrollLeft / t.clientWidth) + 1) + ' / ' + t.children.length; }, { passive: true });
	});

	// Aparición lenta de las piezas.
	if (!quieto && document.querySelector('.surge')) {
		document.documentElement.classList.add('js');
		var luz = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ver'); luz.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
		todos('.surge', function (n) { luz.observe(n); });
	}

	// Videos sin sonido: solo corren cuando están en pantalla.
	todos('video[data-auto]', function (v) {
		new IntersectionObserver(function (e) {
			if (!e[0].isIntersecting) v.pause();
			else if (!quieto) v.play().catch(function () {});
		}, { threshold: 0.2 }).observe(v);
	});

	// Ventana con el video completo.
	var ventana = document.getElementById('ventana');
	if (ventana) {
		var video = ventana.querySelector('video');
		todos('[data-ventana]', function (b) {
			b.addEventListener('click', function () { ventana.showModal(); video.currentTime = 0; video.play().catch(function () {}); });
		});
		document.getElementById('cerrar').addEventListener('click', function () { ventana.close(); });
		ventana.addEventListener('click', function (e) { if (e.target === ventana) ventana.close(); });
		ventana.addEventListener('close', function () { video.pause(); });
	}

	// Video de campaña, siempre en silencio: arranca después de la intro.
	var film = document.getElementById('film');
	if (film) {
		if (quieto) film.controls = true;
		film.addEventListener('loadedmetadata', function () { if (film.duration > 5) film.currentTime = 2.4; }, { once: true });
	}

	// Tiras de fotos con flechas.
	todos('[data-mover]', function (b) {
		b.addEventListener('click', function () {
			var t = document.getElementById(b.dataset.tira);
			t.scrollBy({ left: b.dataset.mover * t.clientWidth * 0.6, behavior: quieto ? 'auto' : 'smooth' });
		});
	});

	// Foto fija que cambia con el modelo que se está leyendo.
	var fotos = document.querySelectorAll('.fija img');
	if (fotos.length) {
		var ojo = new IntersectionObserver(function (es) {
			es.forEach(function (e) {
				if (e.isIntersecting) Array.prototype.forEach.call(fotos, function (f, i) { f.classList.toggle('ve', i === +e.target.dataset.paso); });
			});
		}, { rootMargin: '-50% 0px -50% 0px' });
		todos('[data-paso]', function (p) { ojo.observe(p); });
	}
})();
