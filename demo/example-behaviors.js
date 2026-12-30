const mounts = [];
const root0 = document
	.getElementById('container-300')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root0) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount0 }) => {
				if (root0.isConnected) mount0(root0);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'container-300',
					error,
				),
			),
	);
}
const root1 = document
	.getElementById('container-500')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root1) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount1 }) => {
				if (root1.isConnected) mount1(root1);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'container-500',
					error,
				),
			),
	);
}
const root2 = document
	.getElementById('viewport-768')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root2) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount2 }) => {
				if (root2.isConnected) mount2(root2);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'viewport-768',
					error,
				),
			),
	);
}
const root3 = document
	.getElementById('view-entry')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root3) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount3 }) => {
				if (root3.isConnected) mount3(root3);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'view-entry',
					error,
				),
			),
	);
}
const root4 = document
	.getElementById('view-half')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root4) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount4 }) => {
				if (root4.isConnected) mount4(root4);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'view-half',
					error,
				),
			),
	);
}
const root5 = document
	.getElementById('view-preload')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root5) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount5 }) => {
				if (root5.isConnected) mount5(root5);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'view-preload',
					error,
				),
			),
	);
}
const root6 = document
	.getElementById('responsive-sources')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root6) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount6 }) => {
				if (root6.isConnected) mount6(root6);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'responsive-sources',
					error,
				),
			),
	);
}
const root7 = document
	.getElementById('named-media-breakpoints')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root7) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount7 }) => {
				if (root7.isConnected) mount7(root7);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'named-media-breakpoints',
					error,
				),
			),
	);
}
const root8 = document
	.getElementById('request-event')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root8) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount8 }) => {
				if (root8.isConnected) mount8(root8);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'request-event',
					error,
				),
			),
	);
}
const root9 = document
	.getElementById('state-visibility')
	?.querySelector(
		':scope > .code-demo-pair > .demo, :scope > .code-demo-pair > tabbed-interface[data-demo-tabs] > .demo',
	);
if (root9) {
	mounts.push(
		import('../examples/./behaviors/demo.js')
			.then(({ mount: mount9 }) => {
				if (root9.isConnected) mount9(root9);
			})
			.catch((error) =>
				console.error(
					'Example behavior could not load:',
					'state-visibility',
					error,
				),
			),
	);
}
await Promise.all(mounts);
