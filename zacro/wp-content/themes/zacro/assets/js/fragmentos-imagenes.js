/**
 * ZACRO — Fragmentos / vista de imágenes: modal/lightbox.
 *
 * Clic en una tarjeta del grid abre la imagen COMPLETA a su proporción real
 * (sin recortar), centrada, al máximo tamaño que quepa (ancho y alto). El
 * grid (miniaturas recortadas) no cambia. Cierre accesible: X, Escape o clic
 * fuera. La transición de apertura es CSS y se desactiva con
 * prefers-reduced-motion (solo aparece/desaparece). Mismo patrón que el modal
 * de video, pero para imagen.
 */
( function () {
	'use strict';

	var modal = document.getElementById( 'frag-img-modal' );
	if ( ! modal ) {
		return;
	}
	var img = modal.querySelector( '.frag-img-modal-img' );
	var cap = modal.querySelector( '.frag-img-modal-cap' );
	var open = false;
	var lastFocus = null;

	function openModal( src, title ) {
		if ( ! src ) {
			return;
		}
		lastFocus = document.activeElement;
		open = true;
		img.setAttribute( 'src', src );
		img.setAttribute( 'alt', title || '' );
		cap.textContent = title || '';
		modal.hidden = false;
		document.documentElement.style.overflow = 'hidden';
		var closeBtn = modal.querySelector( '.frag-img-modal-close' );
		if ( closeBtn ) {
			closeBtn.focus();
		}
	}

	function closeModal() {
		if ( ! open ) {
			return;
		}
		open = false;
		modal.hidden = true;
		document.documentElement.style.overflow = '';
		img.removeAttribute( 'src' );
		if ( lastFocus && lastFocus.focus ) {
			lastFocus.focus();
		}
	}

	document.addEventListener( 'click', function ( e ) {
		var opener = e.target.closest ? e.target.closest( '[data-frag-img-open]' ) : null;
		if ( opener ) {
			e.preventDefault();
			openModal( opener.getAttribute( 'data-src' ), opener.getAttribute( 'data-title' ) );
			return;
		}
		var closer = e.target.closest ? e.target.closest( '[data-frag-img-close]' ) : null;
		if ( closer ) {
			e.preventDefault();
			closeModal();
		}
	}, false );

	document.addEventListener( 'keydown', function ( e ) {
		if ( ( e.key === 'Escape' || e.key === 'Esc' ) && open ) {
			closeModal();
		}
	} );
} )();
