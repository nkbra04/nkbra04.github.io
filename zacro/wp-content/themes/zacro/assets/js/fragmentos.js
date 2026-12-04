/**
 * ZACRO — Fragmentos / vista de videos.
 *
 * 1) Miniaturas: reproducen en loop/muted/autoplay SOLO cuando están visibles
 *    dentro del contenedor scroll (.frag-scroll) — IntersectionObserver con
 *    root = ese contenedor. Fuera de vista se pausan. El src real se asigna la
 *    primera vez que entran (preload="none" + data-src) para no descargar los
 *    6 de golpe. prefers-reduced-motion: NO autoplay (queda el poster + play).
 * 2) Modal/lightbox: clic en una miniatura abre el video a mayor tamaño con
 *    controles, pausando las miniaturas. Cierre por X, Escape o clic fuera.
 */
( function () {
	'use strict';

	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var thumbs = [].slice.call( document.querySelectorAll( '.frag-vid-el' ) );
	var modal = document.getElementById( 'frag-modal' );
	var modalVideo = modal ? modal.querySelector( '.frag-modal-video' ) : null;
	var scrollRoot = document.querySelector( '.frag-scroll' );

	var modalOpen = false;
	var visible = [];
	var lastFocus = null;

	function ensureSrc( v ) {
		if ( ! v.getAttribute( 'src' ) && v.dataset.src ) {
			v.setAttribute( 'src', v.dataset.src );
		}
	}

	function playThumb( v ) {
		if ( reduced || modalOpen ) { return; }
		ensureSrc( v );
		var p = v.play();
		if ( p && p.catch ) { p.catch( function () {} ); }
	}

	function pauseThumb( v ) {
		try { v.pause(); } catch ( e ) {}
	}

	// ---- Autoplay por visibilidad ----
	if ( 'IntersectionObserver' in window && thumbs.length ) {
		var io = new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( en ) {
				var v = en.target;
				var idx = visible.indexOf( v );
				if ( en.isIntersecting && en.intersectionRatio > 0.25 ) {
					if ( idx === -1 ) { visible.push( v ); }
					playThumb( v );
				} else {
					if ( idx !== -1 ) { visible.splice( idx, 1 ); }
					pauseThumb( v );
				}
			} );
		}, { root: scrollRoot || null, threshold: [ 0, 0.25, 0.6 ] } );
		thumbs.forEach( function ( v ) { io.observe( v ); } );
	} else if ( ! reduced ) {
		thumbs.forEach( playThumb );
	}

	// ---- Modal ----
	function openModal( src ) {
		if ( ! modal || ! modalVideo || ! src ) { return; }
		lastFocus = document.activeElement;
		modalOpen = true;
		thumbs.forEach( pauseThumb );
		modalVideo.setAttribute( 'src', src );
		modal.hidden = false;
		document.documentElement.style.overflow = 'hidden';
		var closeBtn = modal.querySelector( '.frag-modal-close' );
		if ( closeBtn ) { closeBtn.focus(); }
		modalVideo.muted = false;
		var p = modalVideo.play();
		if ( p && p.catch ) { p.catch( function () {} ); }
	}

	function closeModal() {
		if ( ! modalOpen ) { return; }
		modalOpen = false;
		try { modalVideo.pause(); } catch ( e ) {}
		modalVideo.removeAttribute( 'src' );
		try { modalVideo.load(); } catch ( e ) {}
		modal.hidden = true;
		document.documentElement.style.overflow = '';
		if ( lastFocus && lastFocus.focus ) { lastFocus.focus(); }
		// Reanuda las miniaturas que siguen visibles.
		visible.slice().forEach( playThumb );
	}

	document.addEventListener( 'click', function ( e ) {
		var opener = e.target.closest ? e.target.closest( '[data-frag-open]' ) : null;
		if ( opener ) {
			e.preventDefault();
			openModal( opener.getAttribute( 'data-src' ) );
			return;
		}
		var closer = e.target.closest ? e.target.closest( '[data-frag-close]' ) : null;
		if ( closer ) {
			e.preventDefault();
			closeModal();
		}
	}, false );

	document.addEventListener( 'keydown', function ( e ) {
		if ( ( e.key === 'Escape' || e.key === 'Esc' ) && modalOpen ) {
			closeModal();
		}
	} );
} )();
