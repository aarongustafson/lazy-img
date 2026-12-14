import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { LazyImgElement } from '../lazy-img.js';

const read = (path) => readFileSync(path, 'utf8');
const manifest = JSON.parse(read('custom-elements.json'));
const declaration = manifest.modules
	.find((module) => module.path === 'lazy-img.js')
	.declarations.find((item) => item.name === 'LazyImgElement');

it('describes the reflected configuration and read-only state without exposing lifecycle helpers', () => {
	const members = declaration.members;
	const writable = members.filter((member) => !member.readonly);
	expect(writable.map((member) => member.attribute).sort()).toEqual(
		[...LazyImgElement.observedAttributes].sort(),
	);
	expect(
		members
			.filter((member) => member.readonly)
			.map((member) => member.name),
	).toEqual(['loaded', 'qualifies']);
	const types = read('lazy-img.d.ts');
	for (const member of members) {
		const descriptor = Object.getOwnPropertyDescriptor(
			LazyImgElement.prototype,
			member.name,
		);
		expect(descriptor?.get, member.name).toBeTypeOf('function');
		if (member.readonly) {
			expect(descriptor.set, member.name).toBeUndefined();
			expect(types).toContain(`readonly ${member.name}: boolean`);
		} else {
			expect(descriptor.set, member.name).toBeTypeOf('function');
			expect(member.reflects, member.name).toBe(true);
			expect(types).toContain(
				`get ${member.name}(): ${member.type.text}`,
			);
			expect(types).toContain(
				`set ${member.name}(value: string | null | undefined)`,
			);
		}
	}
});

it('keeps the typed activation detail aligned with the manifest event', () => {
	expect(declaration.events.map((event) => event.name)).toEqual([
		'lazy-img:loaded',
	]);
	expect(declaration.events[0].type.text).toBe(
		'CustomEvent<{ src: string }>',
	);
	const types = read('lazy-img.d.ts');
	expect(types).toMatch(
		/interface LazyImgLoadedEventDetail\s*\{[^}]*src: string;/,
	);
	expect(types).toContain(
		"'lazy-img:loaded': CustomEvent<LazyImgLoadedEventDetail>",
	);
	expect(read('define.d.ts')).toContain("import './lazy-img.js'");
});

it('includes the class-only and registration exports in the published contract', async () => {
	const pkg = JSON.parse(read('package.json'));
	const modules = {
		'./index.js': await import('../index.js'),
		'./lazy-img.js': await import('../lazy-img.js'),
		'./define.js': await import('../define.js'),
	};
	for (const [path, entry] of Object.entries(pkg.exports)) {
		if (typeof entry === 'string') {
			expect(pkg.files).toContain(entry.replace('./', ''));
			continue;
		}
		for (const target of [entry.import, entry.types]) {
			expect(pkg.files, path).toContain(target.replace('./', ''));
			expect(read(target)).not.toBe('');
		}
		const module = manifest.modules.find(
			(item) => item.path === entry.import.replace('./', ''),
		);
		const exported = modules[entry.import];
		for (const entry of module.exports.filter(
			(item) => item.kind === 'js',
		)) {
			expect(exported[entry.name]).toBeTypeOf('function');
		}
	}
	const registrations = manifest.modules.flatMap((module) =>
		module.exports
			.filter((entry) => entry.kind === 'custom-element-definition')
			.map((entry) => [module.path, entry.name]),
	);
	expect(registrations).toEqual([['define.js', 'lazy-img']]);
});
