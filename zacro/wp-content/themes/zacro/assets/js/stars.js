/**
 * ZACRO — cielo estrellado de la sección Sobre Nosotros (canvas).
 *
 * Estrellas titilantes (densidad/tamaños/colores variados) + cometas que
 * cruzan con dirección y tiempo ALEATORIOS. Eficiente: un canvas, FPS
 * contenido (~30), pausa con la pestaña oculta. Se dibuja BAJO el velo y el
 * CRT sutil del cascarón (va en el slot .section-bg, z-index 0).
 *
 * prefers-reduced-motion: cielo ESTÁTICO — estrellas quietas (sin titilar)
 * y sin cometas.
 */
( function () {
	'use strict';

	var canvas = document.getElementById( 'zacro-stars' );
	if ( ! canvas ) {
		return;
	}

	var ctx = canvas.getContext( '2d' );
	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' );

	var BG = '#030308';
	// Paleta sesgada a blanco-azulado, con toques cian/teal (como el Figma).
	var COLORS = [ '#dde8ff', '#dde8ff', '#dde8ff', '#dde8ff', '#c9d8ff', '#4fc3f7', '#4db6ac' ];

	var FPS = 30;
	var INTERVAL = 1000 / FPS;
	var DPR = Math.min( window.devicePixelRatio || 1, 2 );

	var stars = [];
	var comets = [];
	var rafId = null;
	var last = 0;
	var prevT = 0;
	var nextComet = -1;

	function rand( a, b ) {
		return a + Math.random() * ( b - a );
	}

	function W() { return canvas.width / DPR; }
	function H() { return canvas.height / DPR; }

	function build() {
		var rect = canvas.getBoundingClientRect();
		var w = Math.max( 1, Math.round( rect.width ) );
		var h = Math.max( 1, Math.round( rect.height ) );
		canvas.width = Math.round( w * DPR );
		canvas.height = Math.round( h * DPR );
		ctx.setTransform( DPR, 0, 0, DPR, 0, 0 );

		// densidad ~ 1 estrella por 5500 px², acotada
		var count = Math.min( 170, Math.max( 40, Math.round( ( w * h ) / 5500 ) ) );
		stars = [];
		for ( var i = 0; i < count; i++ ) {
			var twinkles = Math.random() < 0.55;
			stars.push( {
				x: Math.random() * w,
				y: Math.random() * h,
				size: Math.random() < 0.16 ? 2 : 1,
				color: COLORS[ ( Math.random() * COLORS.length ) | 0 ],
				base: rand( 0.35, 1 ),
				amp: twinkles ? rand( 0.45, 0.94 ) : 0,
				spd: rand( 0.0006, 0.0022 ),
				ph: Math.random() * Math.PI * 2,
			} );
		}
		comets = [];
		nextComet = -1;
	}

	function spawnComet() {
		var w = W();
		var h = H();
		var ltr = Math.random() < 0.6;                       // dirección aleatoria
		var y = rand( 0.06, 0.55 ) * h;                      // arriba-media (deja recorrido)
		var slope = rand( 0.12, 0.32 ) * ( Math.random() < 0.85 ? 1 : -0.5 ); // casi siempre desciende
		var speed = rand( 170, 320 );                        // px/s (independiente de FPS)
		var vx = ltr ? speed : -speed;
		var vy = speed * slope;
		var len = rand( 80, 150 );
		comets.push( { x: ltr ? -len : w + len, y: y, vx: vx, vy: vy, len: len } );
	}

	function drawStatic() {
		var w = W();
		var h = H();
		ctx.fillStyle = BG;
		ctx.fillRect( 0, 0, w, h );
		for ( var i = 0; i < stars.length; i++ ) {
			var s = stars[ i ];
			ctx.globalAlpha = s.base;
			ctx.fillStyle = s.color;
			ctx.fillRect( s.x, s.y, s.size, s.size );
		}
		ctx.globalAlpha = 1;
	}

	function frame( t ) {
		var w = W();
		var h = H();
		ctx.fillStyle = BG;
		ctx.fillRect( 0, 0, w, h );

		// estrellas (parpadeo suave por seno)
		for ( var i = 0; i < stars.length; i++ ) {
			var s = stars[ i ];
			var a = s.amp
				? s.base * ( 1 - s.amp * ( 0.5 + 0.5 * Math.sin( t * s.spd + s.ph ) ) )
				: s.base;
			if ( a < 0.02 ) {
				continue;
			}
			ctx.globalAlpha = a;
			ctx.fillStyle = s.color;
			ctx.fillRect( s.x, s.y, s.size, s.size );
		}
		ctx.globalAlpha = 1;

		// cometas (aparición aleatoria en el tiempo)
		if ( nextComet < 0 ) {
			nextComet = t + rand( 1500, 4000 );
		}
		if ( t > nextComet ) {
			spawnComet();
			nextComet = t + rand( 2500, 6500 );
		}
		var dt = prevT ? Math.min( t - prevT, 100 ) / 1000 : 0;
		prevT = t;
		for ( var c = comets.length - 1; c >= 0; c-- ) {
			var m = comets[ c ];
			m.x += m.vx * dt;
			m.y += m.vy * dt;
			var vmag = Math.hypot( m.vx, m.vy ) || 1;
			var tailX = m.x - ( m.vx / vmag ) * m.len;
			var tailY = m.y - ( m.vy / vmag ) * m.len;
			var g = ctx.createLinearGradient( tailX, tailY, m.x, m.y );
			g.addColorStop( 0, 'rgba(140,200,255,0)' );
			g.addColorStop( 0.55, 'rgba(165,215,255,0.55)' );
			g.addColorStop( 1, 'rgba(255,255,255,1)' );
			ctx.strokeStyle = g;
			ctx.lineWidth = 2.2;
			ctx.lineCap = 'round';
			ctx.shadowColor = 'rgba(150,205,255,0.85)';
			ctx.shadowBlur = 7;
			ctx.beginPath();
			ctx.moveTo( tailX, tailY );
			ctx.lineTo( m.x, m.y );
			ctx.stroke();
			// núcleo brillante
			ctx.fillStyle = 'rgba(240,248,255,1)';
			ctx.beginPath();
			ctx.arc( m.x, m.y, 1.8, 0, Math.PI * 2 );
			ctx.fill();
			ctx.shadowBlur = 0;
			// remover al salir por CUALQUIER borde (x o y), no solo horizontal
			if ( m.x < -m.len - 20 || m.x > w + m.len + 20 || m.y < -30 || m.y > h + 30 ) {
				comets.splice( c, 1 );
			}
		}
	}

	function loop( t ) {
		rafId = window.requestAnimationFrame( loop );
		if ( t - last < INTERVAL ) {
			return;
		}
		last = t;
		frame( t );
	}

	function stop() {
		if ( rafId !== null ) {
			window.cancelAnimationFrame( rafId );
			rafId = null;
		}
	}

	function start() {
		if ( rafId === null ) {
			last = 0;
			prevT = 0; // evita un salto de dt tras una pausa
			rafId = window.requestAnimationFrame( loop );
		}
	}

	function update() {
		if ( document.hidden ) {
			stop();
			return;
		}
		if ( reduced.matches ) {
			stop();
			drawStatic();
			return;
		}
		start();
	}

	window.addEventListener( 'resize', function () {
		build();
		if ( reduced.matches ) {
			drawStatic();
		}
	} );
	document.addEventListener( 'visibilitychange', update );
	if ( reduced.addEventListener ) {
		reduced.addEventListener( 'change', function () {
			build();
			update();
		} );
	}

	build();
	update();
} )();
