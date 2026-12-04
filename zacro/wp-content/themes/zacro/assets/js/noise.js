/**
 * ZACRO — ruido estático B/N del home (TV sin señal).
 * Buffer offscreen a 1/6 del tamaño, 12 fps, pausado fuera de la vista
 * 'home' o con la pestaña oculta; un solo frame con prefers-reduced-motion.
 */
( function () {
	'use strict';

	var tv = document.getElementById( 'zacro-tv' );
	var canvas = document.getElementById( 'zacro-noise' );
	if ( ! tv || ! canvas ) {
		return;
	}

	var ctx = canvas.getContext( '2d', { alpha: false } );
	var buffer = document.createElement( 'canvas' );
	var bctx = buffer.getContext( '2d', { alpha: false } );
	var img = null;
	var px = null;
	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' );

	var SCALE = 6;          // 1 celda de ruido = ~6px en pantalla
	var INTERVAL = 1000 / 12;
	var rafId = null;
	var last = 0;

	function resize() {
		var rect = canvas.getBoundingClientRect();
		var w = Math.max( 1, Math.round( rect.width ) );
		var h = Math.max( 1, Math.round( rect.height ) );
		if ( canvas.width !== w || canvas.height !== h ) {
			canvas.width = w;
			canvas.height = h;
		}
		buffer.width = Math.max( 1, Math.ceil( w / SCALE ) );
		buffer.height = Math.max( 1, Math.ceil( h / SCALE ) );
		img = bctx.createImageData( buffer.width, buffer.height );
		px = new Uint32Array( img.data.buffer );
		ctx.imageSmoothingEnabled = false;
	}

	function frame() {
		// grises oscuros aleatorios (~#0F a ~#46), ABGR little-endian
		for ( var i = 0; i < px.length; i++ ) {
			var v = 15 + ( ( Math.random() * 56 ) | 0 );
			px[ i ] = 0xff000000 | ( v << 16 ) | ( v << 8 ) | v;
		}
		bctx.putImageData( img, 0, 0 );
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage( buffer, 0, 0, canvas.width, canvas.height );
	}

	function loop( t ) {
		rafId = window.requestAnimationFrame( loop );
		if ( t - last < INTERVAL ) {
			return;
		}
		last = t;
		frame();
	}

	function stop() {
		if ( rafId !== null ) {
			window.cancelAnimationFrame( rafId );
			rafId = null;
		}
	}

	function ensureSize() {
		// si el home estaba display:none al cargar, el canvas midió 1x1
		var rect = canvas.getBoundingClientRect();
		if ( Math.round( rect.width ) !== canvas.width || Math.round( rect.height ) !== canvas.height ) {
			resize();
		}
	}

	function update() {
		var active = tv.getAttribute( 'data-view' ) === 'home' && ! document.hidden;
		if ( ! active ) {
			stop();
			return;
		}
		ensureSize();
		if ( reduced.matches ) {
			stop();
			frame(); // un solo cuadro estático
			return;
		}
		if ( rafId === null ) {
			rafId = window.requestAnimationFrame( loop );
		}
	}

	document.addEventListener( 'visibilitychange', update );
	window.addEventListener( 'resize', function () {
		resize();
		frame();
	} );
	// listo para la Fase 5: reacciona cuando la máquina de estados cambie data-view
	new MutationObserver( update ).observe( tv, { attributes: true, attributeFilter: [ 'data-view' ] } );
	if ( reduced.addEventListener ) {
		reduced.addEventListener( 'change', update );
	}

	resize();
	frame();
	update();
} )();
