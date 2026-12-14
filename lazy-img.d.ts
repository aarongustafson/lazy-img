/** Activation notification; does not report image download or decoding success. */
export interface LazyImgLoadedEventDetail {
	/** Authored source, not the responsive candidate selected by the browser. */
	src: string;
}

export declare class LazyImgElement extends HTMLElement {
	/** Reflected authored values. Null or undefined assignments remove attributes. */
	get src(): string | null;
	set src(value: string | null | undefined);
	/** Defaults to an empty string. Authored text is passed literally to the image. */
	get alt(): string;
	set alt(value: string | null | undefined);
	get srcset(): string | null;
	set srcset(value: string | null | undefined);
	get sizes(): string | null;
	set sizes(value: string | null | undefined);
	get width(): string | null;
	set width(value: string | null | undefined);
	get height(): string | null;
	set height(value: string | null | undefined);
	get loading(): string | null;
	set loading(value: string | null | undefined);
	get decoding(): string | null;
	set decoding(value: string | null | undefined);
	get fetchPriority(): string | null;
	set fetchPriority(value: string | null | undefined);
	get crossOrigin(): string | null;
	set crossOrigin(value: string | null | undefined);
	get referrerPolicy(): string | null;
	set referrerPolicy(value: string | null | undefined);
	get minInlineSize(): string | null;
	set minInlineSize(value: string | null | undefined);
	get namedBreakpoints(): string | null;
	set namedBreakpoints(value: string | null | undefined);
	/** Defaults to "container"; configure the query mode before connecting. */
	get query(): string;
	set query(value: string | null | undefined);
	/** Defaults to "entry 0%"; read when setting up the view observer. */
	get viewRangeStart(): string;
	set viewRangeStart(value: string | null | undefined);
	/** Activation state, initially false. Persists after failure or disconnection. */
	readonly loaded: boolean;
	/** Latest size qualification; not maintained in view mode. */
	readonly qualifies: boolean;
}

declare global {
	interface HTMLElementEventMap {
		'lazy-img:loaded': CustomEvent<LazyImgLoadedEventDetail>;
	}

	interface HTMLElementTagNameMap {
		'lazy-img': LazyImgElement;
	}
}
