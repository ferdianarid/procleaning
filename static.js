/* Only in the static copy: there is no WordPress behind the page, so nothing can receive a form. */
(function () {
	'use strict';
	var MESSAGE = "This form isn't connected yet, so nothing was sent.";

	// Runs before site.js. Invalid input still goes to site.js, which shows the field errors.
	document.addEventListener('submit', function (e) {
		var form = e.target;
		if (!form.matches('form[data-pc-form]:not([data-pc-whatsapp])')) return;
		e.preventDefault();
		if (!form.checkValidity()) return;
		e.stopPropagation();
		var status = form.querySelector('.pc-form-status');
		if (!status) return;
		status.textContent = MESSAGE;
		status.classList.remove('is-success');
		status.classList.add('is-error');
	}, true);

	// The public address is only known in the browser: fill it into the share and copy links.
	var here = location.origin + location.pathname;
	document.querySelectorAll('.pc-copy-link').forEach(function (b) { b.setAttribute('data-url', here); });
	document.querySelectorAll('a[data-pc-share]').forEach(function (a) {
		var url = new URL(a.href);
		url.searchParams.set(a.getAttribute('data-pc-share'), here);
		a.href = url.href;
	});
})();
