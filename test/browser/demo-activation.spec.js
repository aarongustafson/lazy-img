import { expect, test } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

test('example presentations preserve activated images without bypassing view conditions', async ({
	page,
}) => {
	await serveDemo(page, { tabs: true });
	await page.addInitScript(() => {
		window.activations = new Map();
		document.addEventListener('lazy-img:loaded', (event) => {
			window.activations.set(
				event.target,
				(window.activations.get(event.target) || 0) + 1,
			);
		});
	});
	await page.goto('http://code-demo.test/demo/index.html');
	const container = page.locator('#container-300');
	const host = container.locator('tabbed-interface[data-demo-tabs]');
	await expect(host).toHaveCount(1);
	await container
		.getByRole('tab', { name: 'Live example', exact: true })
		.click();
	await expect
		.poll(() =>
			page.locator('#width-1').evaluate((slider) => Number(slider.max)),
		)
		.toBeGreaterThanOrEqual(400);
	await page.locator('#width-1').evaluate((slider) => {
		slider.value = '400';
		slider.dispatchEvent(new Event('input', { bubbles: true }));
	});
	await expect(container.locator('lazy-img')).toHaveAttribute('loaded', '');
	await container.locator('lazy-img img').evaluate((image) => {
		window.preservedImage = image;
		window.preservedHost = image.getRootNode().host;
		window.preservedLive = window.preservedHost.closest('.demo');
	});
	const toggle = page.locator('#demo-tabs-controls button');
	const view = page.locator('#view-demo-2');
	for (const pressed of ['false', 'true', 'false', 'true']) {
		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-pressed', pressed);
		expect(
			await container.locator('lazy-img').evaluate((element) => ({
				sameHost: element === window.preservedHost,
				sameImage:
					element.shadowRoot.querySelector('img') ===
					window.preservedImage,
				sameLive: element.closest('.demo') === window.preservedLive,
				loaded: element.loaded,
				activations: window.activations.get(element),
			})),
		).toEqual({
			sameHost: true,
			sameImage: true,
			sameLive: true,
			loaded: true,
			activations: 1,
		});
		await expect(view).not.toHaveAttribute('loaded');
		await expect(view.locator('img')).toHaveCount(0);
	}
	await page.locator('#view-half').scrollIntoViewIfNeeded();
	await expect(view).not.toHaveAttribute('loaded');
	await page
		.locator('#view-half')
		.getByRole('tab', { name: 'Live example', exact: true })
		.click();
	await view.scrollIntoViewIfNeeded();
	await expect(view).toHaveAttribute('loaded', '');
	await view.locator('img').evaluate((image) => {
		window.preservedViewImage = image;
	});
	await toggle.click();
	await toggle.click();
	expect(
		await view.evaluate((element) => ({
			sameImage:
				element.shadowRoot.querySelector('img') ===
				window.preservedViewImage,
			loaded: element.loaded,
			activations: window.activations.get(element),
		})),
	).toEqual({ sameImage: true, loaded: true, activations: 1 });
});
