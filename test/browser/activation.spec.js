import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.route('**/activation-fixture', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: '<!doctype html><html lang="en"><title>Image activation</title><body style="margin:0"></body></html>',
		}),
	);
	await page.goto('/activation-fixture');
});

test('only activates the intersecting image and preserves activation after network failure', async ({
	page,
}) => {
	await page.route('**/missing-*.svg', (route) => route.abort());
	await page.evaluate(async () => {
		await import(new URL('/define.js', location.href).href);
		window.activations = [];
		for (const id of ['near', 'far']) {
			const element = document.createElement('lazy-img');
			element.id = id;
			element.src = `/missing-${id}.svg`;
			element.query = 'view';
			element.style.cssText =
				`display:block;width:200px;height:100px;` +
				(id === 'far' ? 'margin-top:1500px' : '');
			element.addEventListener('lazy-img:loaded', (event) => {
				window.activations.push({
					id,
					detail: event.detail,
					flags: [event.bubbles, event.composed, event.cancelable],
					hasImage: !!element.shadowRoot.querySelector('img'),
					loaded: element.loaded,
				});
			});
			document.body.append(element);
		}
	});
	await expect(page.locator('#near')).toHaveAttribute('loaded', '');
	await expect(page.locator('#far')).not.toHaveAttribute('loaded');
	await expect(page.locator('#far img')).toHaveCount(0);
	await expect
		.poll(() =>
			page.locator('#near img').evaluate((image) => ({
				complete: image.complete,
				width: image.naturalWidth,
			})),
		)
		.toEqual({ complete: true, width: 0 });
	await expect(page.locator('#near')).toHaveAttribute('loaded', '');
	await page.locator('#far').evaluate((element) => {
		element.alt = 'Niños & niñas <jugando>';
		element.scrollIntoView();
	});
	await expect(page.locator('#far')).toHaveAttribute('loaded', '');
	await expect(page.locator('#far img')).toHaveAttribute(
		'alt',
		'Niños & niñas <jugando>',
	);
	await page.locator('#far').evaluate((element) => {
		element.remove();
		document.body.append(element);
	});
	expect(await page.evaluate(() => window.activations)).toEqual(
		['near', 'far'].map((id) => ({
			id,
			detail: { src: `/missing-${id}.svg` },
			flags: [true, true, false],
			hasImage: true,
			loaded: true,
		})),
	);
	await page.locator('#far').evaluate((element) => {
		element.query = 'media';
		element.query = 'view';
	});
	expect(
		await page.evaluate(() => window.activations.map(({ id }) => id)),
	).toEqual(['near', 'far', 'far', 'far']);
});

test('waits for the configured visible fraction, including the initial notification', async ({
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 600 });
	await page.evaluate(async () => {
		await import(new URL('/define.js', location.href).href);
		const element = document.createElement('lazy-img');
		element.id = 'partial';
		element.query = 'view';
		element.viewRangeStart = 'entry 50%';
		element.src =
			'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>';
		element.style.cssText =
			'display:block;position:absolute;top:550px;width:200px;height:400px';
		document.body.append(element);
		window.firstIntersection = new Promise((resolve) => {
			const observer = new IntersectionObserver((entries) => {
				if (entries[0].isIntersecting) {
					observer.disconnect();
					resolve();
				}
			});
			observer.observe(element);
		});
	});
	await page.evaluate(() => window.firstIntersection);
	await expect(page.locator('#partial')).not.toHaveAttribute('loaded');
	await expect(page.locator('#partial img')).toHaveCount(0);
	await page.locator('#partial').evaluate((element) => {
		element.style.top = '300px';
	});
	await expect(page.locator('#partial')).toHaveAttribute('loaded', '');
});

test('class-only imports do not register and pre-definition properties wait for intersection', async ({
	page,
}) => {
	await page.evaluate(async () => {
		await import(new URL('/index.js', location.href).href);
		if (customElements.get('lazy-img'))
			throw new Error('The class-only entry registered the element.');
		const element = document.createElement('lazy-img');
		element.id = 'upgrade';
		element.src = '/missing-upgrade.svg';
		element.query = 'view';
		element.minInlineSize = '0';
		element.style.cssText =
			'display:block;margin-top:1500px;width:200px;height:100px';
		document.body.append(element);
		const { defineLazyImg } = await import(
			new URL('/define.js', location.href).href
		);
		if (!defineLazyImg())
			throw new Error('The browser definition helper failed.');
	});
	await expect(page.locator('#upgrade')).not.toHaveAttribute('loaded');
	await expect(page.locator('#upgrade img')).toHaveCount(0);
	expect(
		await page.locator('#upgrade').evaluate((element) => ({
			query: element.query,
			src: element.src,
			minInlineSize: element.minInlineSize,
			ownQuery: Object.hasOwn(element, 'query'),
		})),
	).toEqual({
		query: 'view',
		src: '/missing-upgrade.svg',
		minInlineSize: '0',
		ownQuery: false,
	});
	await page.locator('#upgrade').scrollIntoViewIfNeeded();
	await expect(page.locator('#upgrade')).toHaveAttribute('loaded', '');
});

test('upgrading a detached element replays every primitive property without activating it', async ({
	page,
}) => {
	const configuration = [
		[
			'src',
			'src',
			'/missing-detached.svg',
			'/missing-detached-updated.svg',
		],
		['alt', 'alt', 'Niños & niñas', 'Un campo <tranquilo> & verde'],
		['srcset', 'srcset', '/small.svg 400w, /large.svg 800w', null],
		['sizes', 'sizes', '100vw', null],
		['width', 'width', '600', '800'],
		['height', 'height', '400', '600'],
		['loading', 'loading', 'lazy', 'eager'],
		['decoding', 'decoding', 'async', 'sync'],
		['fetchPriority', 'fetchpriority', 'low', 'high'],
		['crossOrigin', 'crossorigin', 'anonymous', 'use-credentials'],
		['referrerPolicy', 'referrerpolicy', 'no-referrer', 'same-origin'],
		['minInlineSize', 'min-inline-size', '0', null],
		['namedBreakpoints', 'named-breakpoints', 'medium, large', null],
		['query', 'query', 'view', 'view'],
		['viewRangeStart', 'view-range-start', 'entry 50%', 'entry 0%'],
	];
	const result = await page.evaluate(async (configuration) => {
		const { LazyImgElement } = await import(
			new URL('/index.js', location.href).href
		);
		const element = document.createElement('lazy-img');
		element.id = 'detached';
		element.style.cssText =
			'display:block;margin-top:1500px;width:200px;height:100px';
		element.setAttribute('src', '/authored-original.svg');
		element.setAttribute('query', 'media');
		for (const [property, , value] of configuration) {
			element[property] = value;
		}
		window.detachedActivations = 0;
		element.addEventListener('lazy-img:loaded', () => {
			window.detachedActivations += 1;
		});
		customElements.define('lazy-img', LazyImgElement);
		customElements.upgrade(element);
		const snapshot = () => ({
			ownProperties: configuration
				.map(([property]) => property)
				.filter((property) => Object.hasOwn(element, property)),
			properties: Object.fromEntries(
				configuration.map(([property]) => [
					property,
					element[property],
				]),
			),
			attributes: Object.fromEntries(
				configuration.map(([, attribute]) => [
					attribute,
					element.getAttribute(attribute),
				]),
			),
			imageCount: element.shadowRoot.querySelectorAll('img').length,
			loaded: element.loaded,
			activations: window.detachedActivations,
			connected: element.isConnected,
		});
		const upgraded = snapshot();
		for (const [property, , , value] of configuration) {
			element[property] = value;
		}
		window.detachedImage = element;
		return { upgraded, assigned: snapshot() };
	}, configuration);
	for (const [stage, valueIndex] of [
		['upgraded', 2],
		['assigned', 3],
	]) {
		expect(result[stage]).toEqual({
			ownProperties: [],
			properties: Object.fromEntries(
				configuration.map((entry) => [entry[0], entry[valueIndex]]),
			),
			attributes: Object.fromEntries(
				configuration.map((entry) => [entry[1], entry[valueIndex]]),
			),
			imageCount: 0,
			loaded: false,
			activations: 0,
			connected: false,
		});
	}
	await page.evaluate(() => document.body.append(window.detachedImage));
	await expect(page.locator('#detached')).not.toHaveAttribute('loaded');
	await expect(page.locator('#detached img')).toHaveCount(0);
	await page.locator('#detached').scrollIntoViewIfNeeded();
	await expect(page.locator('#detached')).toHaveAttribute('loaded', '');
	expect(await page.evaluate(() => window.detachedActivations)).toBe(1);
});

test('a shared observation batch cannot activate a target reconnected offscreen during delivery', async ({
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 600 });
	await page.evaluate(async () => {
		await import(new URL('/define.js', location.href).href);
		const images = ['first', 'second'].map((id, index) => {
			const element = document.createElement('lazy-img');
			element.id = id;
			element.query = 'view';
			element.src =
				'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>';
			element.style.cssText = `position:absolute;top:${index * 150}px;width:200px;height:100px`;
			return element;
		});
		images[0].addEventListener('lazy-img:loaded', () => {
			images[1].remove();
			images[1].style.top = '2000px';
			document.body.append(images[1]);
		});
		document.body.append(...images);
	});
	await expect(page.locator('#first')).toHaveAttribute('loaded', '');
	await expect(page.locator('#second')).not.toHaveAttribute('loaded');
	await expect(page.locator('#second img')).toHaveCount(0);
	await page.locator('#second').scrollIntoViewIfNeeded();
	await expect(page.locator('#second')).toHaveAttribute('loaded', '');
});
