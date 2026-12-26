export function mount(root) {
	const document = root.ownerDocument;
	const window = document.defaultView;
	const cleanups = [];
	const listen = (target, type, callback) => {
		target.addEventListener(type, callback);
		cleanups.push(() => target.removeEventListener(type, callback));
	};
	const findId = (id) =>
		[...root.querySelectorAll('[id]')].find((element) => element.id === id);
	const viewport = findId('viewport-width');
	if (viewport) {
		const update = () => {
			viewport.textContent = window.innerWidth;
		};
		update();
		listen(window, 'resize', update);
	}
	const mq = findId('current-mq');
	if (mq) {
		const update = () => {
			mq.textContent =
				window
					.getComputedStyle(document.documentElement)
					.getPropertyValue('--lazy-img-mq')
					.trim() || 'not set';
		};
		update();
		listen(window, 'resize', update);
	}
	for (const slider of root.querySelectorAll('[data-resize]')) {
		const container = findId(slider.dataset.resize);
		const tracker = [...root.querySelectorAll('.width-tracker')].find(
			(element) => element.dataset.container === slider.dataset.resize,
		);
		if (!container || !tracker)
			throw new Error(
				`Missing resize target for ${slider.dataset.resize}.`,
			);
		listen(slider, 'input', () => {
			container.style.width = `${slider.value}px`;
		});
		const observer = new window.ResizeObserver((entries) => {
			const entry = entries.find((item) => item.target === container);
			const style = window.getComputedStyle(container);
			const parent = container.parentElement;
			const parentStyle = window.getComputedStyle(parent);
			const spacing = [
				'paddingLeft',
				'paddingRight',
				'borderLeftWidth',
				'borderRightWidth',
			].reduce(
				(total, property) => total + parseFloat(style[property]),
				0,
			);
			const width = Math.round(
				entry?.contentBoxSize?.[0]?.inlineSize ??
					entry?.contentRect.width ??
					container.getBoundingClientRect().width - spacing,
			);
			const available = Math.max(
				0,
				Math.floor(
					parent.clientWidth -
						parseFloat(parentStyle.paddingLeft) -
						parseFloat(parentStyle.paddingRight) -
						spacing,
				),
			);
			tracker.textContent = width;
			slider.max = Math.max(width, available);
			slider.value = width;
		});
		observer.observe(container);
		observer.observe(container.parentElement);
		cleanups.push(() => observer.disconnect());
	}
	for (const host of root.querySelectorAll('lazy-img[id]')) {
		const viewStatus = findId(
			host.id.replace('view-demo-', 'view-status-'),
		);
		const status =
			host.id === 'event-demo' ? findId('event-status') : viewStatus;
		if (!status || status === host) continue;
		const start = window.performance.now();
		const report = (event) => {
			const message = event
				? host.id === 'event-demo'
					? `Event fired: request started for ${event.detail.src}. Download success is not confirmed by this event.`
					: `Request started after ${((window.performance.now() - start) / 1000).toFixed(2)}s — ${event.detail.src}. Download success is not confirmed by this event.`
				: `Request started before tracking — ${host.getAttribute('src')}. Download success is not confirmed.`;
			status.querySelector('small').textContent = message;
			if (viewStatus && viewStatus !== host)
				status.classList.add('loaded');
		};
		listen(host, 'lazy-img:loaded', report);
		if (host.hasAttribute('loaded')) report();
	}
	const state = findId('state-demo-img');
	const display = findId('state-display');
	if (state && display) {
		const update = () => {
			const loaded = state.hasAttribute('loaded');
			const qualifies = state.hasAttribute('qualifies');
			display.textContent = loaded
				? qualifies
					? 'Requested and qualifies (visible). Download success is not confirmed.'
					: "Requested but doesn't qualify (hidden by CSS)."
				: qualifies
					? 'Not requested yet, but qualifies.'
					: "Not requested; doesn't qualify.";
		};
		const observer = new window.MutationObserver(update);
		observer.observe(state, {
			attributes: true,
			attributeFilter: ['loaded', 'qualifies'],
		});
		cleanups.push(() => observer.disconnect());
		update();
	}
	const dispose = () => {
		for (const cleanup of cleanups.splice(0)) cleanup();
	};
	listen(window, 'pagehide', (event) => {
		if (!event.persisted) dispose();
	});
	return dispose;
}
