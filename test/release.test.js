import { execFileSync } from 'node:child_process';
import {
	cp,
	mkdir,
	mkdtemp,
	readFile,
	rm,
	stat,
	symlink,
	writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('trims block-edge margins inside demo sections', async () => {
	const styles = await readFile('demo/demo-shell.css', 'utf8');
	expect(styles).toMatch(
		/\.demo-section(?:,\s*\.api-reference)?\s*\{[^}]*\bmargin-trim:\s*block;/,
	);
});

it('updates authored ESM pins and regenerates both demo imports without changing checkout versions', async () => {
	const originalPackage = await readFile('package.json', 'utf8');
	const originalDemo = await readFile('demo/esm.html', 'utf8');
	const pkg = JSON.parse(originalPackage);
	const root = await mkdtemp(join(tmpdir(), 'lazy-release-'));
	try {
		await mkdir(join(root, 'scripts'));
		for (const folder of ['examples', 'scripts', 'demo'])
			await cp(folder, join(root, folder), { recursive: true });
		for (const file of [
			'lazy-img.js',
			'define.js',
			'index.js',
			'custom-elements.json',
			'README.md',
			'LICENSE',
		])
			await cp(file, join(root, file));
		await symlink(
			resolve('node_modules'),
			join(root, 'node_modules'),
			'dir',
		);
		for (const version of ['99.0.0-beta.1+build.2', '99.0.0']) {
			await writeFile(
				join(root, 'package.json'),
				JSON.stringify({ ...pkg, version }),
			);
			execFileSync(
				process.execPath,
				['scripts/update-demo-versions.js'],
				{ cwd: root },
			);
			execFileSync(process.execPath, ['scripts/build-examples.js'], {
				cwd: root,
			});
			expect(
				(
					await readFile(
						join(root, 'examples/esm/registration.html'),
						'utf8',
					)
				).split(`${pkg.name}@${version}/`),
			).toHaveLength(2);
			expect(
				(await readFile(join(root, 'demo/esm.html'), 'utf8')).split(
					`${pkg.name}@${version}/`,
				),
			).toHaveLength(3);
		}
		execFileSync(process.execPath, ['scripts/build-pages.js'], {
			cwd: root,
		});
		await expect(
			stat(join(root, '_site/node_modules')),
		).rejects.toMatchObject({
			code: 'ENOENT',
		});
		expect(
			await readFile(join(root, '_site/examples/assets/sample.svg')),
		).toEqual(await readFile('examples/assets/sample.svg'));
		expect(
			await readFile(join(root, '_site/examples/behaviors/demo.js')),
		).toEqual(await readFile('examples/behaviors/demo.js'));
		expect(await readFile('package.json', 'utf8')).toBe(originalPackage);
		expect(await readFile('demo/esm.html', 'utf8')).toBe(originalDemo);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
