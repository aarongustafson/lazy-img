import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('activation lifecycle', () => {
	let observers;

	beforeEach(() => {
		observers = [];
		vi.stubGlobal(
			'IntersectionObserver',
			class {
				constructor(callback, options) {
					this.notify = callback;
					this.options = options;
					this.observe = vi.fn();
					this.unobserve = vi.fn();
					this.disconnect = vi.fn();
					this.records = [];
					this.takeRecords = vi.fn(() => this.records.splice(0));
					observers.push(this);
				}
			},
		);
	});

	afterEach(() => {
		document.body.replaceChildren();
		vi.unstubAllGlobals();
	});

	function createView() {
		const element = document.createElement('lazy-img');
		element.src = '/image.svg';
		element.query = 'view';
		return element;
	}

	function intersect(observer, target, ratio = 1) {
		observer.notify([
			{ target, isIntersecting: true, intersectionRatio: ratio },
		]);
	}

	it('waits for connection and intersection despite configuration callbacks', () => {
		const element = createView();
		const loaded = vi.fn();
		element.addEventListener('lazy-img:loaded', loaded);
		expect(element.loaded).toBe(false);
		expect(element.shadowRoot.querySelector('img')).toBeNull();
		document.body.append(element);
		element.alt = 'Un paisaje';
		element.minInlineSize = '0';
		expect(element.loaded).toBe(false);
		expect(element.shadowRoot.querySelector('img')).toBeNull();
		intersect(observers[0], element);
		expect(element.loaded).toBe(true);
		expect(element.qualifies).toBe(false);
		expect(element.shadowRoot.querySelector('img').alt).toBe('Un paisaje');
		expect(loaded).toHaveBeenCalledOnce();
		const event = loaded.mock.calls[0][0];
		expect(event.detail).toEqual({ src: '/image.svg' });
		expect([event.bubbles, event.composed, event.cancelable]).toEqual([
			true,
			true,
			false,
		]);
		element.query = 'media';
		element.query = 'view';
		expect(element.loaded).toBe(true);
		expect(loaded).toHaveBeenCalledTimes(3);
	});

	it('only activates the intersecting target after its threshold is met', () => {
		const first = createView();
		const second = createView();
		first.viewRangeStart = second.viewRangeStart = 'entry 50%';
		document.body.append(first, second);
		expect(observers).toHaveLength(1);
		intersect(observers[0], first, 0.1);
		expect(first.loaded).toBe(false);
		intersect(observers[0], first, 0.5);
		expect(first.loaded).toBe(true);
		expect(second.loaded).toBe(false);
		intersect(observers[0], second);
		expect(second.loaded).toBe(true);
		expect(observers[0].disconnect).toHaveBeenCalledOnce();
	});

	it('ignores queued intersections after disconnect and from an old connection', () => {
		const element = createView();
		document.body.append(element);
		const stale = observers[0];
		element.remove();
		intersect(stale, element);
		expect(element.loaded).toBe(false);
		document.body.append(element);
		intersect(stale, element);
		expect(element.loaded).toBe(false);
		intersect(observers[1], element);
		expect(element.loaded).toBe(true);
	});

	it('keeps watching when an intersection has no source yet', () => {
		const element = document.createElement('lazy-img');
		element.query = 'view';
		document.body.append(element);
		intersect(observers[0], element);
		expect(element.loaded).toBe(false);
		expect(observers[0].unobserve).not.toHaveBeenCalled();
		element.src = '/image.svg';
		expect(element.loaded).toBe(false);
		intersect(observers[0], element);
		expect(element.loaded).toBe(true);
	});

	it('discards queued records for a disconnected target without losing another target notification', async () => {
		const first = createView();
		const second = createView();
		document.body.append(first, second);
		const observer = observers[0];
		observer.records.push(
			...[first, second].map((target) => ({
				target,
				isIntersecting: true,
				intersectionRatio: 1,
			})),
		);
		first.remove();
		document.body.append(first);
		expect(observers).toHaveLength(1);
		observer.notify(observer.takeRecords());
		await Promise.resolve();
		expect(first.loaded).toBe(false);
		expect(first.shadowRoot.querySelector('img')).toBeNull();
		expect(second.loaded).toBe(true);
		intersect(observer, first);
		expect(first.loaded).toBe(true);
	});

	it('does not deliver an in-flight batch to a registration created during that batch', () => {
		const first = createView();
		const second = createView();
		first.addEventListener('lazy-img:loaded', () => {
			second.remove();
			document.body.append(second);
		});
		document.body.append(first, second);
		const observer = observers[0];
		observer.notify(
			[first, second].map((target) => ({
				target,
				isIntersecting: true,
				intersectionRatio: 1,
			})),
		);
		expect(observers).toHaveLength(1);
		expect(first.loaded).toBe(true);
		expect(second.loaded).toBe(false);
		intersect(observer, second);
		expect(second.loaded).toBe(true);
	});

	it('replays pre-definition properties before rendering or qualifying', () => {
		const element = document.createElement('lazy-img');
		Object.defineProperties(element, {
			src: { configurable: true, value: '/image.svg' },
			query: { configurable: true, value: 'view' },
			minInlineSize: { configurable: true, value: '0' },
		});
		const loaded = vi.fn();
		element.addEventListener('lazy-img:loaded', loaded);
		document.body.append(element);
		expect(element.loaded).toBe(false);
		expect(element.shadowRoot.querySelector('img')).toBeNull();
		expect(Object.hasOwn(element, 'query')).toBe(false);
		intersect(observers[0], element);
		expect(loaded).toHaveBeenCalledOnce();
	});

	it('does not reobserve an activated image when its event listener reconnects it', () => {
		const element = createView();
		element.addEventListener('lazy-img:loaded', () => {
			element.remove();
			document.body.append(element);
		});
		document.body.append(element);
		intersect(observers[0], element);
		expect(element.loaded).toBe(true);
		expect(observers).toHaveLength(1);
		expect(observers[0].disconnect).toHaveBeenCalledOnce();
	});

	it('passes authored image text and URLs literally without interpreting markup', () => {
		const element = createView();
		element.alt = 'Niños & niñas <jugando> "juntos"';
		element.src = '/image.svg?a=1&b=2';
		document.body.append(element);
		intersect(observers[0], element);
		const image = element.shadowRoot.querySelector('img');
		expect(image.getAttribute('alt')).toBe(element.alt);
		expect(image.getAttribute('src')).toBe(element.src);
		element.alt = '<img src=x onerror=alert(1)> & texto';
		expect(image.getAttribute('alt')).toBe(element.alt);
		expect(element.shadowRoot.querySelectorAll('img')).toHaveLength(1);
	});
});
