/**
 * ZACRO — máquina de estados de la experiencia (bidireccional).
 *
 * splash → PRESS START / Enter / Space → apagado TV → home
 * home   → clic en el título ZACRO o botón Atrás → apagado TV → splash
 * Escape o "saltar intro" → home directo (sin animación)
 * Volver de una página real (categoría) → home directo, sin apagado.
 *
 * Historial: cada vista tiene su entrada ({zacro:'splash'|'home'});
 * popstate reproduce el apagado ANTES de mostrar el destino. Si llega
 * un popstate en medio de una transición, se hace corte directo para
 * no desincronizar historial y data-view. `gen` invalida callbacks
 * (animationend/fallbacks) de transiciones anteriores.
 *
 * prefers-reduced-motion: fundidos de ~200ms en ambos sentidos.
 */
( function () {
	'use strict';

	var KEY = 'zacro_intro';
	var tv = document.getElementById( 'zacro-tv' );
	if ( ! tv ) {
		return;
	}

	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var offEl = tv.querySelector( '.tv-off' );
	var busy = false;
	var gen = 0;
	var splashBeneath = false; // ¿hay una entrada 'splash' debajo en el historial?

	function view() {
		return tv.getAttribute( 'data-view' );
	}

	function remember() {
		try {
			window.sessionStorage.setItem( KEY, 'done' );
		} catch ( e ) { /* modo privado, etc. */ }
	}

	function seen() {
		try {
			return window.sessionStorage.getItem( KEY ) === 'done';
		} catch ( e ) {
			return false;
		}
	}

	function histState() {
		try {
			return window.history.state && window.history.state.zacro;
		} catch ( e ) {
			return null;
		}
	}

	function histSet( v, push ) {
		try {
			if ( push ) {
				window.history.pushState( { zacro: v }, '' );
			} else {
				window.history.replaceState( { zacro: v }, '' );
			}
		} catch ( e ) { /* sin History API no hay Atrás animado */ }
	}

	function turnOn( el ) {
		var cleaned = false;
		function handler( e ) {
			if ( 'zacroTurnOn' === e.animationName ) {
				clean();
			}
		}
		function clean() {
			// siempre desengancha el listener (también cuando limpia el timeout,
			// para no acumular un listener por transición)
			if ( ! cleaned ) {
				cleaned = true;
				el.classList.remove( 'turn-on' );
				el.removeEventListener( 'animationend', handler );
			}
		}
		el.classList.add( 'turn-on' );
		el.addEventListener( 'animationend', handler );
		window.setTimeout( clean, 700 );
	}

	/** Fija la vista final y cierra la transición en curso. */
	function settle( target, withTurnOn ) {
		gen++; // invalida fallbacks/animationend pendientes
		busy = false;
		tv.setAttribute( 'data-view', target );
		if ( 'home' === target ) {
			remember();
		}
		if ( withTurnOn && ! reduced ) {
			turnOn( tv.querySelector( 'home' === target ? '.view-home' : '.view-splash' ) );
		}
	}

	/** Apagado de TV (o fundido reduced-motion) hacia `target`. */
	function transition( target ) {
		if ( busy ) {
			settle( target, false ); // corte directo: nunca dos a la vez
			return;
		}
		busy = true;
		gen++;
		var g = gen;

		if ( reduced ) {
			tv.setAttribute( 'data-view', 'home' === target ? 'fadeout' : 'fadeout-home' );
			window.setTimeout( function () {
				if ( g === gen ) {
					settle( target, false );
				}
			}, 220 );
			return;
		}

		tv.setAttribute( 'data-view', 'home' === target ? 'poweroff' : 'poweroff-home' );
		window.setTimeout( function () {
			if ( g === gen ) {
				settle( target, true ); // fallback duro si animationend se pierde
			}
		}, 1100 );
	}

	// Fin de la fase (c) del apagado: negro breve y vista destino.
	if ( offEl ) {
		offEl.addEventListener( 'animationend', function ( e ) {
			if ( 'zacroDotOut' !== e.animationName || ! busy ) {
				return;
			}
			var target = 'poweroff' === view() ? 'home' : ( 'poweroff-home' === view() ? 'splash' : null );
			if ( ! target ) {
				return;
			}
			var g = gen;
			window.setTimeout( function () {
				if ( g === gen ) {
					settle( target, true );
				}
			}, 150 );
		} );
	}

	// ---- Disparadores ----

	function pressStart() {
		if ( busy || 'splash' !== view() ) {
			return;
		}
		histSet( 'home', true );
		splashBeneath = true;
		transition( 'home' );
	}

	/** home → splash: mismo apagado, contenido invertido (clic en ZACRO o Atrás). */
	function homeToSplash() {
		if ( busy || 'home' !== view() ) {
			return;
		}
		if ( splashBeneath ) {
			window.history.back(); // popstate ejecuta la transición
		} else {
			histSet( 'splash', false );
			transition( 'splash' );
		}
	}

	/** Escape / saltar intro: home directo, sin animación. */
	function skipToHome() {
		if ( 'home' === view() ) {
			return;
		}
		var alreadyHome = 'home' === histState();
		histSet( 'home', ! alreadyHome );
		splashBeneath = true;
		settle( 'home', false );
	}

	window.addEventListener( 'popstate', function ( e ) {
		var target = e.state && e.state.zacro;
		if ( 'home' !== target && 'splash' !== target ) {
			return;
		}
		if ( target === view() ) {
			return;
		}
		if ( busy ) {
			settle( target, false ); // corte directo, historial manda
			return;
		}
		if ( 'splash' === target && 'home' === view() ) {
			splashBeneath = false; // esa entrada se está consumiendo
			transition( 'splash' );
		} else if ( 'home' === target && 'splash' === view() ) {
			splashBeneath = true;
			transition( 'home' );
		} else {
			settle( target, false );
		}
	} );

	// bfcache: al restaurar el documento, re-sincronizar con el historial
	window.addEventListener( 'pageshow', function ( e ) {
		if ( ! e.persisted ) {
			return;
		}
		var hs = histState();
		if ( ( 'home' === hs || 'splash' === hs ) && hs !== view() ) {
			settle( hs, false );
		}
	} );

	// ---- BOOT ----
	var hs = histState();
	if ( 'home' === hs || 'splash' === hs ) {
		// recarga o regreso desde una página real: donde diga el historial,
		// SIN apagado y SIN intro
		tv.setAttribute( 'data-view', hs );
		if ( 'home' === hs ) {
			remember();
		}
	} else if ( seen() ) {
		tv.setAttribute( 'data-view', 'home' ); // intro ya vista en esta sesión
	}
	histSet( view(), false ); // normaliza la entrada actual
	splashBeneath = false;

	// ---- Cableado ----
	var ps = tv.querySelector( '.ps-label' );
	if ( ps ) {
		ps.addEventListener( 'click', pressStart );
	}

	var homeTitle = tv.querySelector( '.home-panel-title' );
	if ( homeTitle ) {
		homeTitle.addEventListener( 'click', homeToSplash ); // <button>: Enter/Space nativos
	}

	var skip = document.querySelector( '.skip-intro' );
	if ( skip ) {
		skip.addEventListener( 'click', function ( e ) {
			e.preventDefault();
			skipToHome();
		} );
	}

	document.addEventListener( 'keydown', function ( e ) {
		if ( 'Escape' === e.key ) {
			skipToHome();
			return;
		}
		if ( ( 'Enter' === e.key || ' ' === e.key )
			&& 'splash' === view()
			&& document.activeElement !== skip ) {
			e.preventDefault();
			pressStart();
		}
	} );
} )();
