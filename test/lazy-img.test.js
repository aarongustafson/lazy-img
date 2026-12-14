import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LazyImgElement } from '../lazy-img.js';

describe('LazyImgElement', () => {
	let element;

	beforeEach(() => {
		// Register the custom element
		if (!customElements.get('lazy-img')) {
			customElements.define('lazy-img', LazyImgElement);
		}
		element = document.createElement('lazy-img');
		document.body.appendChild(element);
	});

	afterEach(() => {
		if (element?.isConnected) {
			element.remove();
		}
		document.body.innerHTML = '';
		document.documentElement.style.removeProperty('--lazy-img-mq');
		vi.restoreAllMocks();
		element = null;
	});

	describe('Basic functionality', () => {
		it('should be defined', () => {
			expect(customElements.get('lazy-img')).toBe(LazyImgElement);
		});

		it('should create an instance', () => {
			expect(element).toBeInstanceOf(LazyImgElement);
			expect(element).toBeInstanceOf(HTMLElement);
		});

		it('should have a shadow root', () => {
			expect(element.shadowRoot).toBeTruthy();
		});
	});

	describe('Shadow DOM best practices', () => {
		it('creates shadow root during construction', () => {
			const instance = new LazyImgElement();
			expect(instance.shadowRoot).toBeTruthy();
		});

		it('supports hidden attribute on the host element', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('hidden', '');
			const style = element.shadowRoot.querySelector('style');
			expect(element.hidden).toBe(true);
			expect(style.textContent).toContain(':host([hidden])');
		});

		it('applies the default display style from CSS', () => {
			element.setAttribute('src', 'test.jpg');
			const style = element.shadowRoot.querySelector('style');
			expect(style.textContent).toContain(
				'display: var(--lazy-img-display, block);',
			);
		});
	});

	describe('Attributes', () => {
		it('should observe required attributes', () => {
			const observed = LazyImgElement.observedAttributes;
			expect(observed).toContain('src');
			expect(observed).toContain('alt');
			expect(observed).toContain('srcset');
			expect(observed).toContain('sizes');
			expect(observed).toContain('min-inline-size');
			expect(observed).toContain('named-breakpoints');
			expect(observed).toContain('query');
		});

		it('should render image with src and alt', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('alt', 'Test image');

			const img = element.shadowRoot.querySelector('img');
			expect(img).toBeTruthy();
			expect(img.getAttribute('src')).toBe('test.jpg');
			expect(img.getAttribute('alt')).toBe('Test image');
		});

		it('should render srcset when provided', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute(
				'srcset',
				'test-400.jpg 400w, test-800.jpg 800w',
			);

			const img = element.shadowRoot.querySelector('img');
			expect(img.getAttribute('srcset')).toBe(
				'test-400.jpg 400w, test-800.jpg 800w',
			);
		});

		it('should render sizes when provided', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('sizes', '(max-width: 600px) 400px, 800px');

			const img = element.shadowRoot.querySelector('img');
			expect(img.getAttribute('sizes')).toBe(
				'(max-width: 600px) 400px, 800px',
			);
		});

		it('should default alt to empty string if not provided', () => {
			element.setAttribute('src', 'test.jpg');

			const img = element.shadowRoot.querySelector('img');
			expect(img.getAttribute('alt')).toBe('');
		});

		it('should pass through all img attributes comprehensively', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('alt', 'Test image');
			element.setAttribute(
				'srcset',
				'test-400.jpg 400w, test-800.jpg 800w',
			);
			element.setAttribute('sizes', '(max-width: 600px) 400px, 800px');
			element.setAttribute('width', '800');
			element.setAttribute('height', '600');
			element.setAttribute('loading', 'lazy');
			element.setAttribute('decoding', 'async');
			element.setAttribute('fetchpriority', 'high');
			element.setAttribute('crossorigin', 'anonymous');
			element.setAttribute('referrerpolicy', 'no-referrer');

			const img = element.shadowRoot.querySelector('img');
			expect(img.getAttribute('src')).toBe('test.jpg');
			expect(img.getAttribute('alt')).toBe('Test image');
			expect(img.getAttribute('srcset')).toBe(
				'test-400.jpg 400w, test-800.jpg 800w',
			);
			expect(img.getAttribute('sizes')).toBe(
				'(max-width: 600px) 400px, 800px',
			);
			expect(img.getAttribute('width')).toBe('800');
			expect(img.getAttribute('height')).toBe('600');
			expect(img.getAttribute('loading')).toBe('lazy');
			expect(img.getAttribute('decoding')).toBe('async');
			expect(img.getAttribute('fetchpriority')).toBe('high');
			expect(img.getAttribute('crossorigin')).toBe('anonymous');
			expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
		});
	});

	describe('Properties', () => {
		it('reflects src property to attribute and render output', () => {
			element.src = 'property.jpg';
			element.alt = 'Property image';
			const img = element.shadowRoot.querySelector('img');
			expect(element.getAttribute('src')).toBe('property.jpg');
			expect(img.getAttribute('src')).toBe('property.jpg');
		});

		it('reflects camelCase image properties to dashed attributes', () => {
			element.crossOrigin = 'anonymous';
			expect(element.getAttribute('crossorigin')).toBe('anonymous');
			element.fetchPriority = 'high';
			expect(element.getAttribute('fetchpriority')).toBe('high');
		});

		it('provides default query and viewRangeStart values', () => {
			expect(element.query).toBe('container');
			expect(element.viewRangeStart).toBe('entry 0%');
		});

		it('exposes read-only boolean state properties', () => {
			expect(element.loaded).toBe(false);
			element.setAttribute('loaded', '');
			expect(element.loaded).toBe(true);
			element.setAttribute('qualifies', '');
			expect(element.qualifies).toBe(true);
		});
	});

	describe('Immediate loading (no conditions)', () => {
		it('should load image immediately when no min-inline-size or named-breakpoints', () => {
			element.setAttribute('src', 'immediate.jpg');

			const img = element.shadowRoot.querySelector('img');
			expect(img).toBeTruthy();
			expect(img.getAttribute('src')).toBe('immediate.jpg');
		});
	});

	describe('Container query mode', () => {
		it('should default to container query mode', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '500');

			// Query attribute should default to "container"
			expect(element.getAttribute('query')).toBeNull(); // Not set explicitly
			// Component should set up shared ResizeObserver
			expect(element._resizeCallback).toBeTruthy();
			expect(element._observedTarget).toBeTruthy();
		});
		it('should not load image until container reaches min-inline-size', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '500');

			// Initially, image should not be loaded if we haven't checked size yet
			// This is implementation-dependent, but we can check the _loaded flag
			expect(element._loaded).toBe(false);
		});
	});

	describe('Media query mode', () => {
		it('should set up window resize listener in media query mode', () => {
			// Need to disconnect first to clear any existing observers
			element.disconnectedCallback();

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '768');
			element.setAttribute('query', 'media');

			// Manually trigger setup since we disconnected
			element._setupResizeWatcher();

			expect(element._handleResize).toBeTruthy();
		});

		it('should clean up resize listener on disconnect', () => {
			// Need to disconnect first to clear any existing observers
			element.disconnectedCallback();

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '768');
			element.setAttribute('query', 'media');

			// Manually trigger setup
			element._setupResizeWatcher();

			// Verify callback is registered
			expect(element._handleResize).toBeTruthy();

			element.disconnectedCallback();

			// Verify callback is cleaned up
			expect(element._handleResize).toBeNull();
		});

		it('should share window resize listener between multiple instances in media query mode', () => {
			// Create two lazy-img elements using media query mode
			const element1 = document.createElement('lazy-img');
			const element2 = document.createElement('lazy-img');

			document.body.appendChild(element1);
			document.body.appendChild(element2);

			element1.setAttribute('src', 'test1.jpg');
			element1.setAttribute('min-inline-size', '768');
			element1.setAttribute('query', 'media');
			element1.connectedCallback();

			element2.setAttribute('src', 'test2.jpg');
			element2.setAttribute('min-inline-size', '1024');
			element2.setAttribute('query', 'media');
			element2.connectedCallback();

			// Both should have their own callbacks
			expect(element1._handleResize).toBeTruthy();
			expect(element2._handleResize).toBeTruthy();
			expect(element1._handleResize).not.toBe(element2._handleResize);

			// Disconnect first element
			element1.disconnectedCallback();
			expect(element1._handleResize).toBeNull();
			expect(element2._handleResize).toBeTruthy();

			// Disconnect second element
			element2.disconnectedCallback();
			expect(element2._handleResize).toBeNull();

			// Clean up DOM
			document.body.removeChild(element1);
			document.body.removeChild(element2);
		});
	});

	describe('Named breakpoints', () => {
		it('should warn if named-breakpoints used without --lazy-img-mq', () => {
			const consoleSpy = vi.spyOn(console, 'warn');

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('named-breakpoints', 'medium, large');

			// Trigger a check
			element._checkAndLoad();

			expect(consoleSpy).toHaveBeenCalledWith(
				expect.stringContaining('--lazy-img-mq'),
			);
		});

		it('should use --lazy-img-mq CSS custom property when named-breakpoints is set', () => {
			// Set the CSS custom property on :root
			document.documentElement.style.setProperty(
				'--lazy-img-mq',
				'medium',
			);

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('named-breakpoints', 'medium, large');

			element._checkAndLoad();

			// Should have loaded since 'medium' matches
			expect(element._loaded).toBe(true);

			// Cleanup
			document.documentElement.style.removeProperty('--lazy-img-mq');
		});

		it('should not load if --lazy-img-mq does not match named-breakpoints', () => {
			// Set the CSS custom property to a non-matching value
			document.documentElement.style.setProperty(
				'--lazy-img-mq',
				'small',
			);

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('named-breakpoints', 'medium, large');

			element._checkAndLoad();

			// Should not have loaded since 'small' does not match
			expect(element._loaded).toBe(false);

			// Cleanup
			document.documentElement.style.removeProperty('--lazy-img-mq');
		});
	});

	describe('Events', () => {
		it('should dispatch lazy-img:loaded event when image loads', () => {
			return new Promise((resolve) => {
				element.addEventListener('lazy-img:loaded', (event) => {
					expect(event.detail.src).toBe('test.jpg');
					expect(event.bubbles).toBe(true);
					expect(event.composed).toBe(true);
					resolve();
				});

				element.setAttribute('src', 'test.jpg');
				// Trigger load manually since no conditions
				element._loadImage();
			});
		});
	});

	describe('Lifecycle', () => {
		it('should clean up ResizeObserver on disconnect', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '500');

			const callback = element._resizeCallback;
			const target = element._observedTarget;
			expect(callback).toBeTruthy();
			expect(target).toBeTruthy();

			element.disconnectedCallback();

			expect(element._resizeCallback).toBeNull();
			expect(element._observedTarget).toBeNull();
		});

		it('should share ResizeObserver between multiple instances with same parent', () => {
			// Create a parent container
			const parent = document.createElement('div');
			document.body.appendChild(parent);

			// Create two lazy-img elements with the same parent
			const element1 = document.createElement('lazy-img');
			const element2 = document.createElement('lazy-img');

			parent.appendChild(element1);
			parent.appendChild(element2);

			element1.setAttribute('src', 'test1.jpg');
			element1.setAttribute('min-inline-size', '400');

			element2.setAttribute('src', 'test2.jpg');
			element2.setAttribute('min-inline-size', '500');

			// Both elements should observe the same target (parent)
			expect(element1._observedTarget).toBe(parent);
			expect(element2._observedTarget).toBe(parent);

			// Both should have their own callbacks registered
			expect(element1._resizeCallback).toBeTruthy();
			expect(element2._resizeCallback).toBeTruthy();
			expect(element1._resizeCallback).not.toBe(element2._resizeCallback);

			// Clean up
			element1.disconnectedCallback();
			element2.disconnectedCallback();
			document.body.removeChild(parent);
		});

		it('should automatically clean up shared observer when all instances disconnect', async () => {
			// Create a parent container
			const parent = document.createElement('div');
			document.body.appendChild(parent);

			// Create two lazy-img elements with the same parent
			const element1 = document.createElement('lazy-img');
			const element2 = document.createElement('lazy-img');

			parent.appendChild(element1);
			parent.appendChild(element2);

			element1.setAttribute('src', 'test1.jpg');
			element1.setAttribute('min-inline-size', '400');

			element2.setAttribute('src', 'test2.jpg');
			element2.setAttribute('min-inline-size', '500');

			// Verify both are registered
			expect(element1._observedTarget).toBe(parent);
			expect(element2._observedTarget).toBe(parent);

			// Disconnect first element - shared observer should still exist
			element1.disconnectedCallback();
			expect(element1._observedTarget).toBeNull();
			expect(element2._observedTarget).toBe(parent); // Second still connected

			// Disconnect second element - shared observer should be cleaned up automatically
			element2.disconnectedCallback();
			expect(element2._observedTarget).toBeNull();

			// Clean up DOM
			document.body.removeChild(parent);
		});

		it('should clear throttle timeout on disconnect', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '500');

			// Set a throttle timeout
			element._throttleTimeout = setTimeout(() => {}, 1000);
			const timeoutId = element._throttleTimeout;

			element.disconnectedCallback();

			expect(element._throttleTimeout).toBeNull();
		});
	});

	describe('Literal image attributes', () => {
		it('should not parse HTML in src attribute', () => {
			element.setAttribute(
				'src',
				'test.jpg"><script>alert("xss")</script>',
			);

			expect(element.shadowRoot.querySelector('script')).toBeNull();
			expect(
				element.shadowRoot.querySelector('img').getAttribute('src'),
			).toBe(element.src);
		});

		it('should not parse HTML in alt attribute', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('alt', '<script>alert("xss")</script>');

			expect(element.shadowRoot.querySelector('script')).toBeNull();
			expect(element.shadowRoot.querySelector('img').alt).toBe(
				element.alt,
			);
		});
	});

	describe('Performance', () => {
		it('should throttle resize checks', () => {
			vi.useFakeTimers();

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '500');

			const checkSpy = vi.spyOn(element, '_checkAndLoad');

			// Trigger multiple throttled calls
			element._throttledResize(() => element._checkAndLoad());
			element._throttledResize(() => element._checkAndLoad());
			element._throttledResize(() => element._checkAndLoad());

			// Should not be called yet
			expect(checkSpy).not.toHaveBeenCalled();

			// Fast forward time
			vi.advanceTimersByTime(150);

			// Should be called once
			expect(checkSpy).toHaveBeenCalledTimes(1);

			vi.useRealTimers();
		});
	});

	describe('Edge cases', () => {
		it('should handle invalid min-inline-size', () => {
			const consoleSpy = vi.spyOn(console, 'warn');

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', 'invalid');

			element._checkAndLoad();

			expect(consoleSpy).toHaveBeenCalledWith(
				expect.stringContaining('valid number'),
			);
		});

		it('should not reload image if already loaded', () => {
			element.setAttribute('src', 'test.jpg');
			element._loaded = true;

			const initialHTML = element.shadowRoot.innerHTML;

			// Try to change src
			element.setAttribute('src', 'new-test.jpg');

			// Should not have changed because already loaded
			const newHTML = element.shadowRoot.innerHTML;
			expect(newHTML).toBe(initialHTML);
		});

		it('should handle missing src attribute', () => {
			element.setAttribute('alt', 'No source');

			const img = element.shadowRoot.querySelector('img');
			expect(img).toBeFalsy();
		});
	});

	describe('CSS Custom Properties', () => {
		it('should support --lazy-img-display custom property', () => {
			element.setAttribute('src', 'test.jpg');

			const style = element.shadowRoot.querySelector('style');
			expect(style.textContent).toContain('--lazy-img-display');
		});
	});

	describe('State attributes', () => {
		it('should set loaded attribute when image loads', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('alt', 'Test');

			// Initially should not have loaded attribute
			expect(element.hasAttribute('loaded')).toBe(false);

			// Trigger load
			element._loadImage();

			// Should now have loaded attribute
			expect(element.hasAttribute('loaded')).toBe(true);
		});

		it('should set qualifies attribute when conditions are met', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '300');

			// Set current size below threshold
			element._currentSize = 200;
			element._checkAndLoad();

			// Should not qualify
			expect(element.hasAttribute('qualifies')).toBe(false);

			// Set current size above threshold
			element._currentSize = 400;
			element._checkAndLoad();

			// Should qualify
			expect(element.hasAttribute('qualifies')).toBe(true);
		});

		it('should remove qualifies attribute when conditions are no longer met', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '300');

			// Set current size above threshold
			element._currentSize = 400;
			element._checkAndLoad();
			expect(element.hasAttribute('qualifies')).toBe(true);

			// Set current size below threshold
			element._currentSize = 200;
			element._checkAndLoad();
			expect(element.hasAttribute('qualifies')).toBe(false);
		});

		it('should maintain loaded attribute even when qualifies changes', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '300');

			// Load the image
			element._currentSize = 400;
			element._checkAndLoad();
			expect(element.hasAttribute('loaded')).toBe(true);
			expect(element.hasAttribute('qualifies')).toBe(true);

			// Resize below threshold
			element._currentSize = 200;
			element._checkAndLoad();

			// loaded should persist, qualifies should be removed
			expect(element.hasAttribute('loaded')).toBe(true);
			expect(element.hasAttribute('qualifies')).toBe(false);
		});

		it('should restore qualifies when resized back above threshold after loading', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('min-inline-size', '300');

			// Initial state - below threshold
			element._currentSize = 200;
			element._checkAndLoad();
			expect(element.hasAttribute('loaded')).toBe(false);
			expect(element.hasAttribute('qualifies')).toBe(false);

			// Resize above threshold - should load
			element._currentSize = 400;
			element._checkAndLoad();
			expect(element.hasAttribute('loaded')).toBe(true);
			expect(element.hasAttribute('qualifies')).toBe(true);

			// Resize below threshold - qualifies should be removed
			element._currentSize = 200;
			element._checkAndLoad();
			expect(element.hasAttribute('loaded')).toBe(true);
			expect(element.hasAttribute('qualifies')).toBe(false);

			// Resize above threshold again - qualifies should come back
			element._currentSize = 400;
			element._checkAndLoad();
			expect(element.hasAttribute('loaded')).toBe(true);
			expect(element.hasAttribute('qualifies')).toBe(true);
		});

		it('should always set qualifies when no conditions are specified', () => {
			element.setAttribute('src', 'test.jpg');

			element._checkAndLoad();

			expect(element.hasAttribute('qualifies')).toBe(true);
		});
	});

	describe('View mode (IntersectionObserver)', () => {
		it('should load image when element intersects viewport with default settings', (done) => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			element.connectedCallback();

			// Wait for intersection
			setTimeout(() => {
				const img = element.shadowRoot.querySelector('img');
				expect(img).toBeTruthy();
				expect(img.getAttribute('src')).toBe('test.jpg');
				expect(element.hasAttribute('loaded')).toBe(true);
				done();
			}, 100);
		});

		it('should parse entry X% as threshold', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			element.setAttribute('view-range-start', 'entry 50%');
			element.connectedCallback();

			expect(element._intersectionConfig.threshold).toBe(0.5);
			expect(element._intersectionConfig.rootMargin).toBe('0px');
		});

		it('should parse entry -Xpx as rootMargin for preloading', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			element.setAttribute('view-range-start', 'entry -200px');
			element.connectedCallback();

			expect(element._intersectionConfig.rootMargin).toBe(
				'0px 0px 200px 0px',
			);
			expect(element._intersectionConfig.threshold).toBe(0);
		});

		it('should share IntersectionObserver between instances with same config', () => {
			const element1 = document.createElement('lazy-img');
			const element2 = document.createElement('lazy-img');

			document.body.appendChild(element1);
			document.body.appendChild(element2);

			element1.setAttribute('src', 'test1.jpg');
			element1.setAttribute('query', 'view');
			element1.setAttribute('view-range-start', 'entry 25%');
			element1.connectedCallback();

			element2.setAttribute('src', 'test2.jpg');
			element2.setAttribute('query', 'view');
			element2.setAttribute('view-range-start', 'entry 25%');
			element2.connectedCallback();

			// Both should have same config
			expect(element1._intersectionConfig.threshold).toBe(
				element2._intersectionConfig.threshold,
			);
			expect(element1._intersectionConfig.rootMargin).toBe(
				element2._intersectionConfig.rootMargin,
			);

			// Both should have callbacks registered
			expect(element1._intersectionCallback).toBeTruthy();
			expect(element2._intersectionCallback).toBeTruthy();

			// Clean up
			document.body.removeChild(element1);
			document.body.removeChild(element2);
		});

		it('should clean up IntersectionObserver callback on disconnect', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			element.setAttribute('view-range-start', 'entry 10%');
			element.connectedCallback();

			expect(element._intersectionCallback).toBeTruthy();
			expect(element._intersectionConfig).toBeTruthy();

			element.disconnectedCallback();

			expect(element._intersectionCallback).toBeNull();
			expect(element._intersectionConfig).toBeNull();
		});

		it('should automatically clean up shared observer when all instances disconnect', () => {
			const element1 = document.createElement('lazy-img');
			const element2 = document.createElement('lazy-img');

			document.body.appendChild(element1);
			document.body.appendChild(element2);

			element1.setAttribute('src', 'test1.jpg');
			element1.setAttribute('query', 'view');
			element1.setAttribute('view-range-start', 'entry 75%');
			element1.connectedCallback();

			element2.setAttribute('src', 'test2.jpg');
			element2.setAttribute('query', 'view');
			element2.setAttribute('view-range-start', 'entry 75%');
			element2.connectedCallback();

			// Disconnect first element
			element1.disconnectedCallback();
			expect(element1._intersectionCallback).toBeNull();

			// Disconnect second element
			element2.disconnectedCallback();
			expect(element2._intersectionCallback).toBeNull();

			// Clean up DOM
			document.body.removeChild(element1);
			document.body.removeChild(element2);
		});

		it('should warn on invalid view-range-start percentage', () => {
			const consoleSpy = vi
				.spyOn(console, 'warn')
				.mockImplementation(() => {});

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			element.setAttribute('view-range-start', 'entry 150%');
			element.connectedCallback();

			expect(consoleSpy).toHaveBeenCalledWith(
				expect.stringContaining(
					'view-range-start percentage must be between 0 and 100',
				),
			);

			consoleSpy.mockRestore();
		});

		it('should warn on invalid view-range-start format', () => {
			const consoleSpy = vi
				.spyOn(console, 'warn')
				.mockImplementation(() => {});

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			element.setAttribute('view-range-start', 'invalid format');
			element.connectedCallback();

			expect(consoleSpy).toHaveBeenCalledWith(
				expect.stringContaining('invalid view-range-start format'),
			);

			consoleSpy.mockRestore();
		});

		it('should use default values for empty view-range-start', () => {
			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			// No view-range-start set, should use default "entry 0%"
			element.connectedCallback();

			expect(element._intersectionConfig.threshold).toBe(0);
			expect(element._intersectionConfig.rootMargin).toBe('0px');
		});

		it('should not update qualifies attribute in view mode', (done) => {
			// Remove and recreate element to avoid double connectedCallback
			document.body.removeChild(element);
			element = document.createElement('lazy-img');

			element.setAttribute('src', 'test.jpg');
			element.setAttribute('query', 'view');
			document.body.appendChild(element); // This triggers connectedCallback

			// In view mode, qualifies should not be set (one-time load trigger)
			expect(element.hasAttribute('qualifies')).toBe(false);

			setTimeout(() => {
				// Even after loading, qualifies should not be set in view mode
				expect(element.hasAttribute('qualifies')).toBe(false);
				done();
			}, 100);
		});
	});
});
