import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('preserves the lazy-image configurations, native fallback and closed asset list', () => {
	const catalog = JSON.parse(readFileSync('examples/catalog.json', 'utf8'));
	expect(catalog.examples.map(({ id }) => id)).toEqual([
		'basic-usage',
		'container-300',
		'container-500',
		'viewport-768',
		'view-entry',
		'view-half',
		'view-preload',
		'responsive-sources',
		'named-media-breakpoints',
		'request-event',
		'state-visibility',
		'failure-example',
		'native-fallback-example',
		'esm-manual-registration',
		'unpkg-guarded-registration',
	]);
	expect(
		catalog.examples.filter(({ storybook }) => storybook !== false),
	).toHaveLength(12);
	expect(catalog.assets).toHaveLength(3);
	for (const { file, output } of catalog.assets)
		expect(readFileSync(output)).toEqual(readFileSync(`examples/${file}`));
	const responsive = catalog.examples.find(
		({ id }) => id === 'responsive-sources',
	);
	expect(responsive.html).toContain(
		'../examples/assets/sample-large.svg 1200w',
	);
	for (const id of [
		'container-300',
		'container-500',
		'responsive-sources',
		'request-event',
		'state-visibility',
	])
		expect(
			catalog.examples.find((example) => example.id === id).live.behavior,
		).toBeDefined();
	expect(
		catalog.examples.find(({ id }) => id === 'named-media-breakpoints')
			.storybook,
	).toBe(false);
	expect(catalog.styles).not.toContain('--lazy-img-mq');
	expect(
		catalog.examples.find(({ id }) => id === 'native-fallback-example')
			.html,
	).toContain('<img');
	const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
	expect(pkg.scripts.version).toBe(
		'node scripts/update-demo-versions.js && npm run examples:build -- --stage && git add examples/esm/registration.html',
	);
	expect(pkg.scripts.postversion).toBe('git push --follow-tags');
	expect(pkg.exports['./examples/catalog.json']).toBe(
		'./examples/catalog.json',
	);
	for (const { output } of catalog.assets)
		expect(pkg.files).toContain(output);
});
