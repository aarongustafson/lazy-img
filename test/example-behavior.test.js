import { afterEach, expect, it, vi } from 'vitest';
import { mount } from '../examples/behaviors/demo.js';

afterEach(() => {
	document.body.replaceChildren();
	vi.unstubAllGlobals();
});

it('resizes only its own example and removes observers and listeners on disposal', () => {
	const observers = [];
	vi.stubGlobal(
		'ResizeObserver',
		class {
			constructor(callback) {
				this.callback = callback;
				this.disconnect = vi.fn();
				observers.push(this);
			}
			observe() {}
		},
	);
	const html =
		'<input type="range" min="0" max="550" value="200" data-resize="container-1"><div id="container-1" style="width:200px"><span class="width-tracker" data-container="container-1">200</span></div>';
	const first = document.createElement('section');
	const second = document.createElement('section');
	first.innerHTML = html;
	second.innerHTML = html;
	document.body.append(first, second);
	const dispose = mount(first);
	const slider = first.querySelector('input');
	slider.value = '300';
	slider.dispatchEvent(new Event('input'));
	expect(first.querySelector('div').style.width).toBe('300px');
	expect(second.querySelector('div').style.width).toBe('200px');
	dispose();
	expect(observers[0].disconnect).toHaveBeenCalledOnce();
	slider.value = '400';
	slider.dispatchEvent(new Event('input'));
	expect(first.querySelector('div').style.width).toBe('300px');
});

it('reports an image already created before mounting without inventing an event time', () => {
	const root = document.createElement('section');
	root.innerHTML =
		'<lazy-img id="view-demo-1" src="../examples/assets/sample.svg" loaded></lazy-img><p id="view-status-1"><small>Waiting</small></p>';
	document.body.append(root);
	const dispose = mount(root);
	expect(root.querySelector('small').textContent).toContain(
		'Request started before tracking',
	);
	expect(root.querySelector('small').textContent).toContain(
		'Download success is not confirmed',
	);
	dispose();
});
