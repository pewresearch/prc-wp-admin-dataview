/**
 * WordPress Dependencies
 */
import apiFetch from '@wordpress/api-fetch';
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { applyFilters } from '@wordpress/hooks';
import { addQueryArgs } from '@wordpress/url';

/**
 * Internal Dependencies
 */
import { decodeRowText } from '../utils/decode-row-text';
import { toRestError } from '../utils/rest-error';
import { viewToQueryArgs } from '../utils/view-to-query-args';

const DEFAULT_REST_PATH = '/prc-api/v3/wp-admin-dataview/list';

/**
 * List rows for a DataViews view.
 *
 * @param {Object} view       DataViews view.
 * @param {string} postType   List id.
 * @param {string} restPath   List endpoint.
 * @param {string} restMethod `POST` sends the arguments as a JSON body, which
 *                            keeps search terms out of URLs and access logs.
 */
export default function usePosts(view, postType, restPath, restMethod = 'GET') {
	const [posts, setPosts] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState(null);
	const [paginationInfo, setPaginationInfo] = useState({
		totalItems: 0,
		totalPages: 1,
	});
	const [refreshToken, setRefreshToken] = useState(0);
	const refresh = useCallback(() => setRefreshToken((n) => n + 1), []);
	const abortRef = useRef(null);

	const resolvedRestPath = restPath || DEFAULT_REST_PATH;
	const args = applyFilters(
		'prcWpAdminDataview.restQuery',
		viewToQueryArgs(view, postType),
		{ view, postType, restPath: resolvedRestPath }
	);
	const method = restMethod === 'POST' ? 'POST' : 'GET';
	const queryKey = JSON.stringify({ path: resolvedRestPath, args, method });

	useEffect(() => {
		if (abortRef.current) {
			abortRef.current.abort();
		}
		const controller = new AbortController();
		abortRef.current = controller;

		setIsLoading(true);
		setError(null);

		const {
			path,
			args: requestArgs,
			method: requestMethod,
		} = JSON.parse(queryKey);
		const request =
			requestMethod === 'POST'
				? { path, method: 'POST', data: requestArgs }
				: { path: addQueryArgs(path, requestArgs) };

		apiFetch({ ...request, signal: controller.signal, parse: false })
			.then(async (response) => {
				const total = parseInt(
					response.headers.get('X-WP-Total') || '0',
					10
				);
				const totalPages = parseInt(
					response.headers.get('X-WP-TotalPages') || '1',
					10
				);
				const data = await response.json();
				setPosts(Array.isArray(data) ? data.map(decodeRowText) : []);
				setPaginationInfo({ totalItems: total, totalPages });
			})
			.catch(async (err) => {
				if (err?.name === 'AbortError') {
					return;
				}
				const normalized = await toRestError(err);
				if (!controller.signal.aborted) {
					setError(normalized);
					setPosts([]);
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) {
					setIsLoading(false);
				}
			});

		return () => controller.abort();
	}, [queryKey, refreshToken]);

	return { posts, isLoading, error, paginationInfo, refresh };
}
