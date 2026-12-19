/* ProCleaning front-end behaviour for the Elementor-built landing page.
 * Elements are found by the CSS ID set in Elementor (custom attributes need Elementor Pro):
 *   #pc-header, #pc-menu-toggle, #pc-nav            header + mobile menu
 *   #pc-nav-<section>                               nav item, highlighted while <section> is on screen
 *   #pc-slider-<name> with #pc-<name>-track, -prev, -next   sliders
 *   form[data-pc-form]                              AJAX forms from the mu-plugin
 */
(function () {
	'use strict';

	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var header = document.getElementById('pc-header');

	/* ---------- mobile menu ---------- */
	var toggle = document.getElementById('pc-menu-toggle');
	var nav = document.getElementById('pc-nav');

	function setMenu(open) {
		if (!header || !toggle) return;
		header.classList.toggle('is-open', open);
		toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
		toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
	}

	if (toggle && nav) {
		nav.setAttribute('aria-label', 'Main');
		toggle.setAttribute('aria-controls', nav.id);
		toggle.setAttribute('type', 'button');
		setMenu(false);
		toggle.addEventListener('click', function () {
			setMenu(!header.classList.contains('is-open'));
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && header.classList.contains('is-open')) {
				setMenu(false);
				toggle.focus();
			}
		});
		document.addEventListener('click', function (e) {
			if (header.classList.contains('is-open') && !header.contains(e.target)) setMenu(false);
		});
	}

	/* ---------- in-page links: smooth scroll below the sticky header ---------- */
	function headerOffset() {
		return header ? header.getBoundingClientRect().height : 0;
	}

	document.addEventListener('click', function (e) {
		var a = e.target.closest('a[href*="#"]');
		if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
		var hash = a.hash;
		if (hash === '#' || hash === '#top' || hash === '') {
			e.preventDefault();
			setMenu(false);
			window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
			history.replaceState(null, '', location.pathname + location.search);
			return;
		}
		var target = document.getElementById(decodeURIComponent(hash.slice(1)));
		if (!target) return;
		e.preventDefault();
		setMenu(false);
		var top = target.getBoundingClientRect().top + window.pageYOffset - headerOffset() + 1;
		window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
		history.replaceState(null, '', hash);
	});

	/* ---------- header shadow + active nav item ---------- */
	var navItems = nav ? Array.prototype.slice.call(nav.querySelectorAll('[id^="pc-nav-"]')) : [];
	// #pc-nav-blog belongs to the section #blog on Home, also when the link itself opens the /blog/ page.
	var sections = navItems.map(function (item) {
		return { item: item, el: document.getElementById(item.id.slice('pc-nav-'.length)) };
	});

	var PAGE_NAV = { // body class => nav item
		'single-post': 'pc-nav-blog', 'pc-listing-blog': 'pc-nav-blog',
		'single-pc_service': 'pc-nav-services', 'pc-listing-services': 'pc-nav-services',
		'pc-about-page': 'pc-nav-about', 'pc-contact-page': 'pc-nav-contact'
	};

	function onScroll() {
		if (header) header.classList.toggle('is-scrolled', window.pageYOffset > 4);
		if (!sections.length) return;
		// Off the Home page none of the sections exist: mark the item the page belongs to.
		if (!sections.some(function (s) { return s.el; })) {
			var here = '';
			Object.keys(PAGE_NAV).forEach(function (cls) {
				if (document.body.classList.contains(cls)) here = PAGE_NAV[cls];
			});
			sections.forEach(function (s) {
				s.item.classList.toggle('is-active', s.item.id === here);
			});
			return;
		}
		var line = headerOffset() + window.innerHeight * 0.3;
		// Nav order differs from page order, so pick the passed section closest to the line.
		var current = sections[0];
		var best = -Infinity;
		sections.forEach(function (s) {
			var top = s.el ? s.el.getBoundingClientRect().top : Infinity;
			if (top <= line && top > best) {
				best = top;
				current = s;
			}
		});
		// Near the bottom the last section can't reach the line; treat it as current.
		if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 2) {
			current = sections[sections.length - 1];
		}
		sections.forEach(function (s) {
			s.item.classList.toggle('is-active', s === current);
		});
	}
	window.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', onScroll);
	onScroll();

	/* ---------- sliders ---------- */
	Array.prototype.forEach.call(document.querySelectorAll('[id^="pc-slider-"]'), function (slider) {
		var name = slider.id.slice('pc-slider-'.length);
		var track = document.getElementById('pc-' + name + '-track');
		if (!track) return;
		var prev = document.getElementById('pc-' + name + '-prev');
		var next = document.getElementById('pc-' + name + '-next');

		function step() {
			var first = track.children[0];
			if (!first) return track.clientWidth;
			var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
			return first.getBoundingClientRect().width + gap;
		}
		function update() {
			var max = track.scrollWidth - track.clientWidth - 2;
			var scrollable = max > 0;
			slider.classList.toggle('is-static', !scrollable);
			[[prev, track.scrollLeft <= 2], [next, track.scrollLeft >= max]].forEach(function (pair) {
				if (!pair[0]) return;
				pair[0].classList.toggle('is-disabled', !scrollable || pair[1]);
				pair[0].setAttribute('aria-disabled', !scrollable || pair[1] ? 'true' : 'false');
			});
		}
		function go(dir) {
			track.scrollBy({ left: dir * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
		}
		[[prev, -1, 'Previous'], [next, 1, 'Next']].forEach(function (cfg) {
			var btn = cfg[0];
			if (!btn) return;
			btn.setAttribute('role', 'button');
			btn.setAttribute('tabindex', '0');
			btn.setAttribute('aria-label', cfg[2] + ' slide');
			btn.addEventListener('click', function () { go(cfg[1]); });
			btn.addEventListener('keydown', function (e) {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					go(cfg[1]);
				}
			});
		});
		track.setAttribute('tabindex', '0');
		track.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
			if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
		});
		track.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', update);
		update();
	});

	/* ---------- scroll reveal ----------
	 * Blocks below the fold fade up as they enter the viewport. Blocks already on screen at load are
	 * left alone (no flash), slider tracks reveal as one block, and the classes are removed once the
	 * animation ends so hover transforms keep working.
	 */
	var REVEAL = [
		'.pc-eyebrow', '.pc-h2', '.pc-section .pc-body', '.pc-card', '.pc-section img', '[id^="pc-"][id$="-track"]',
		'.pc-post-cover', '.pc-post-content > *', '.pc-post-share', '.pc-post-cta', '.pc-post-nav',
		'.pc-related-head', '.pc-related-card', '.pc-contact-list', '.pc-contact-form'
	].join(',');
	if (!reduceMotion && 'IntersectionObserver' in window) {
		var skip = '#pc-header, .pc-site-header, #newsletter, [id^="pc-"][id$="-track"] *';
		var all = Array.prototype.slice.call(document.querySelectorAll(REVEAL));
		var targets = all.filter(function (el) {
			if (el.closest(skip)) return false;
			// Cards in a row that scrolls sideways (team and blog on a phone) show at once.
			for (var q = el.parentElement; q && q !== document.body; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX)) return false;
			// Reveal the outermost match only (a card, not also the image inside it).
			for (var p = el.parentElement; p; p = p.parentElement) if (all.indexOf(p) !== -1) return false;
			var r = el.getBoundingClientRect();
			return r.height > 0 && r.top > window.innerHeight;
		});
		var io = new IntersectionObserver(function (entries) {
			var batch = 0;
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				var el = entry.target;
				io.unobserve(el);
				// Stagger blocks that enter together (a row of cards).
				el.style.setProperty('--pc-delay', Math.min(batch++ * 0.08, 0.4) + 's');
				el.classList.add('is-visible');
				el.addEventListener('transitionend', function done(e) {
					if (e.target !== el || e.propertyName !== 'transform') return;
					el.removeEventListener('transitionend', done);
					el.classList.remove('pc-reveal', 'is-visible');
					el.style.removeProperty('--pc-delay');
				});
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
		targets.forEach(function (el) {
			el.classList.add('pc-reveal');
			io.observe(el);
		});
	}

	/* ---------- blog: copy link ---------- */
	Array.prototype.forEach.call(document.querySelectorAll('.pc-copy-link'), function (btn) {
		var label = btn.textContent;
		btn.addEventListener('click', function () {
			var url = btn.getAttribute('data-url');
			var done = function () {
				btn.textContent = 'Link copied!';
				setTimeout(function () { btn.textContent = label; }, 2000);
			};
			if (navigator.clipboard && window.isSecureContext) {
				navigator.clipboard.writeText(url).then(done);
				return;
			}
			// http://localhost is a secure context, but keep a fallback for plain-http hosts.
			var tmp = document.createElement('textarea');
			tmp.value = url;
			tmp.setAttribute('readonly', '');
			tmp.style.position = 'absolute';
			tmp.style.left = '-9999px';
			document.body.appendChild(tmp);
			tmp.select();
			document.execCommand('copy');
			document.body.removeChild(tmp);
			done();
		});
	});

	/* ---------- contact page: mention the service or plan the visitor came from (?for=…) ---------- */
	var topic = new URLSearchParams(location.search).get('for');
	var messageBox = document.getElementById('pc-contact-message');
	if (topic && messageBox && !messageBox.value) messageBox.value = "I'd like to book: " + topic.slice(0, 80) + '.\n';

	/* ---------- AJAX forms (the WhatsApp version only opens the chat) ---------- */
	Array.prototype.forEach.call(document.querySelectorAll('form[data-pc-form]'), function (form) {
		var status = form.querySelector('.pc-form-status');
		var button = form.querySelector('[type="submit"]');
		var label = button ? button.textContent : '';

		function show(message, ok) {
			if (!status) return;
			status.textContent = message;
			status.classList.toggle('is-success', !!ok);
			status.classList.toggle('is-error', !ok);
		}
		function markFields(fields) {
			Array.prototype.forEach.call(form.querySelectorAll('input, textarea'), function (input) {
				var bad = fields ? !!fields[input.name] : !input.checkValidity();
				input.toggleAttribute('aria-invalid', bad);
			});
		}

		form.addEventListener('input', function (e) {
			if (e.target.hasAttribute('aria-invalid') && e.target.checkValidity()) e.target.removeAttribute('aria-invalid');
		});

		form.addEventListener('submit', function (e) {
			e.preventDefault();
			if (!form.checkValidity()) {
				markFields(null);
				var firstBad = form.querySelector(':invalid');
				show(firstBad && firstBad.validationMessage ? firstBad.validationMessage : 'Please check the form and try again.', false);
				if (firstBad) firstBad.focus();
				return;
			}
			markFields({});
			if (form.hasAttribute('data-pc-whatsapp')) {
				var text = 'Hi ProCleaning, my name is ' + form.elements.name.value.trim() + '.\n\n' + form.elements.text.value.trim();
				var url = form.action + '?text=' + encodeURIComponent(text);
				var chat = window.open(url, '_blank');
				if (!chat) { // pop-up blocked
					location.href = url;
					return;
				}
				chat.opener = null;
				show('WhatsApp is open in a new tab. Press send there to finish.', true);
				return;
			}
			if (button) {
				button.disabled = true;
				button.textContent = (window.pcSite && pcSite.sending) || 'Sending…';
			}
			fetch((window.pcSite && pcSite.ajaxUrl) || form.action, {
				method: 'POST',
				body: new FormData(form),
				credentials: 'same-origin'
			})
				.then(function (res) { return res.json(); })
				.then(function (data) {
					show(data.message, data.ok);
					if (data.ok) form.reset();
					else if (data.fields) markFields(data.fields);
				})
				.catch(function () {
					show((window.pcSite && pcSite.error) || 'Something went wrong. Please try again.', false);
				})
				.then(function () {
					if (button) {
						button.disabled = false;
						button.textContent = label;
					}
				});
		});
	});

	/* ---------- question lists ---------- */
	// Opening a question closes the one before it (shared name on <details>, set by the mu-plugin).
	// When that one sits higher up, keep the clicked question where it was on screen.
	document.querySelectorAll('details[name] > summary').forEach(function (summary) {
		summary.addEventListener('click', function () {
			var top = summary.getBoundingClientRect().top;
			requestAnimationFrame(function () {
				window.scrollBy({ top: summary.getBoundingClientRect().top - top, behavior: 'instant' });
			});
		});
	});
})();
