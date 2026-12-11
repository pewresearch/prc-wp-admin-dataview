/**
 * `apiFetch( { parse: false } )` throws the raw `Response` on a non-2xx
 * status. A `Response` has no `message`, so callers that only read
 * `error.message` hide the server's WP_Error. This turns that `Response` into
 * an `Error` that carries the REST `code`, `message`, and HTTP `status`.
 */

/**
 * Whether a thrown value is a fetch `Response`.
 *
 * @param {*} value Thrown value.
 * @return {boolean} True for a `Response`-like object.
 */
export function isResponse(value) {
	return (
		!!value &&
		typeof value === 'object' &&
		typeof value.status === 'number' &&
		typeof value.text === 'function'
	);
}

/**
 * Normalize anything `apiFetch` throws into an `Error` with `code`, `status`,
 * and `data`. Values that are not a `Response` pass through unchanged.
 *
 * @param {*} thrown Value caught from `apiFetch`.
 * @return {Promise<*>} An `Error` for a `Response`, otherwise `thrown`.
 */
export async function toRestError(thrown) {
	if (!isResponse(thrown)) {
		return thrown;
	}

	let body = null;
	try {
		const text = await thrown.text();
		body = text ? JSON.parse(text) : null;
	} catch {
		body = null;
	}

	const status = thrown.status;
	const code =
		body && typeof body.code === 'string' && body.code ? body.code : '';
	const message =
		body && typeof body.message === 'string' && body.message
			? body.message
			: `The server returned HTTP ${status}${
					thrown.statusText ? ` ${thrown.statusText}` : ''
				}.`;

	const error = new Error(message);
	error.code = code;
	error.status = status;
	error.data = body && typeof body === 'object' ? body.data : undefined;
	return error;
}

/**
 * One line for a list error: the message, then the REST code when there is one.
 *
 * @param {*}      error    Normalized error, or null.
 * @param {string} fallback Text when the error has no message.
 * @return {string} Display text.
 */
export function formatRestError(error, fallback) {
	const message =
		error && typeof error.message === 'string' && error.message
			? error.message
			: fallback;
	const code = error && typeof error.code === 'string' ? error.code : '';
	return code ? `${message} (${code})` : message;
}
