/**
 * ZACRO — navegación entre páginas reales con "carga del caballo".
 *
 * - Intercepta clics en enlaces INTERNOS (mismo origen, no target=_blank,
 *   no #, no admin-bar) y cubre la transición con un overlay a pantalla
 *   completa que reproduce carga-caballo.mp4. Mínimo visible ~1.1s aunque
 *   la carga sea instantánea (local).
 * - Se muestra AL SALIR (clic) y AL ENTRAR (la página nueva lee un flag en
 *   sessionStorage y mantiene el overlay hasta cumplir el mínimo). Un script
 *   temprano en <head> pone data-zacro-nav en <html> para enmascarar el
 *   flash antes de que el overlay parsee.
 * - NO intercepta: enlaces externos (COMPRAR→zacro.store, target=_blank) ni
 *   las transiciones splash↔home (esas son botones sin href, las maneja
 *   intro.js con el apagado de TV).
 * - prefers-reduced-motion: en vez del caballo, un fundido a negro simple.
 * - También arranca/pausa el video de fondo de las secciones según
 *   reduced-motion (si no, el poster queda fijo).
 */
( function () {
	'use strict';

	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var NAV_KEY = 'zacro_nav';
	var MIN_MS = 1100;   // caballo visible como mínimo
	var EXIT_MS = 700;   // cuánto se ve el caballo en la página de salida antes de navegar

	var overlay = document.getElementById( 'zacro-loading' );
	var horse = overlay ? overlay.querySelector( '.zacro-loading-video' ) : null;

	// ---- Video de fondo de sección: play/pausa según reduced-motion ----
	var bg = document.querySelector( '.section-bg-video' );
	if ( bg ) {
		if ( reduced ) {
			try { bg.removeAttribute( 'autoplay' ); bg.pause(); bg.currentTime = 0; } catch ( e ) {}
		} else {
			var pbg = bg.play();
			if ( pbg && pbg.catch ) { pbg.catch( function () {} ); }
		}
	}

	// ---- Overlay ----
	function show( withHorse ) {
		if ( ! overlay ) { return; }
		overlay.classList.add( 'is-active' );
		if ( ! withHorse ) { overlay.classList.add( 'is-fade' ); }
		overlay.setAttribute( 'aria-hidden', 'false' );
		if ( withHorse && horse ) {
			try {
				horse.currentTime = 0;
				var p = horse.play();
				if ( p && p.catch ) { p.catch( function () {} ); }
			} catch ( e ) {}
		}
	}

	function hide() {
		if ( ! overlay ) { return; }
		overlay.classList.remove( 'is-active', 'is-fade' );
		overlay.setAttribute( 'aria-hidden', 'true' );
		document.documentElement.removeAttribute( 'data-zacro-nav' );
		if ( horse ) { try { horse.pause(); } catch ( e ) {} }
	}

	// ---- AL ENTRAR: ¿venimos de una navegación interna? ----
	function onEnter() {
		var raw = null;
		try { raw = window.sessionStorage.getItem( NAV_KEY ); } catch ( e ) {}
		if ( ! raw ) { hide(); return; }
		try { window.sessionStorage.removeItem( NAV_KEY ); } catch ( e ) {}
		var start = parseInt( raw, 10 ) || Date.now();
		show( ! reduced );
		var remaining = reduced ? 0 : Math.max( 0, MIN_MS - ( Date.now() - start ) );
		window.setTimeout( hide, remaining + 100 );
	}

	// ---- AL SALIR: interceptar enlaces internos ----
	function isInternal( a ) {
		if ( ! a || a.target === '_blank' ) { return false; }
		if ( a.hasAttribute( 'download' ) ) { return false; }
		if ( a.closest && a.closest( '#wpadminbar' ) ) { return false; }
		var href = a.getAttribute( 'href' );
		if ( ! href || href.charAt( 0 ) === '#' ) { return false; }
		if ( /^(mailto:|tel:|javascript:)/i.test( href ) ) { return false; }
		var u;
		try { u = new URL( a.href, window.location.href ); } catch ( e ) { return false; }
		if ( u.origin !== window.location.origin ) { return false; }
		if ( u.href === window.location.href ) { return false; } // misma página
		return true;
	}

	document.addEventListener( 'click', function ( e ) {
		if ( e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ) {
			return;
		}
		var a = e.target.closest ? e.target.closest( 'a[href]' ) : null;
		if ( ! a || ! isInternal( a ) ) { return; }
		e.preventDefault();
		var href = a.href;
		try { window.sessionStorage.setItem( NAV_KEY, String( Date.now() ) ); } catch ( err ) {}
		document.documentElement.setAttribute( 'data-zacro-nav', '1' );
		show( ! reduced );
		window.setTimeout( function () {
			window.location.href = href;
		}, reduced ? 180 : EXIT_MS );
	}, false );

	// pageshow cubre carga normal y restauración desde bfcache
	window.addEventListener( 'pageshow', onEnter );
} )();
