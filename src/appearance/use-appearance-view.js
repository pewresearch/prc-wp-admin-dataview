/**
 * WordPress Dependencies
 */
import { useCallback, useEffect, useState } from '@wordpress/element';

/**
 * Internal Dependencies
 */
import { getDefaultLayouts, getDefaultView } from '../components/dataviews';
import { getFieldCapabilities } from '../fields';
import {
	parseLayoutFromSearch,
	removeLayoutFromUrl,
	urlHasFilterParams,
} from '../utils/filter-url-sync';
import filterView from './filter-view';
import {
	appearanceDocumentsEqual,
	createAppearanceSession,
	transitionAppearanceSession,
} from './model';
import {
	isNarrowAdminViewport,
	readAppearanceDocument,
	resolveAppearanceDocument,
	writeAppearanceDocument,
} from './storage';

/**
 * Own the DataViews view and persist its sparse appearance document in localStorage.
 *
 * @param {Object} options                 Hook options.
 * @param {string} options.postType        Post type.
 * @param {Object} options.config          List config.
 * @param {*}      options.initialDocument Localized appearance document.
 * @return {{view: Object, onChangeView: Function}} DataViews state.
 */
export default function useAppearanceView({
	postType,
	config,
	initialDocument,
}) {
	const [session, setSession] = useState(() => {
		const stored = readAppearanceDocument(postType);
		const resolved = resolveAppearanceDocument({
			postType,
			bootDocument: initialDocument,
			isNarrow: isNarrowAdminViewport(),
		});
		if (stored === null || !appearanceDocumentsEqual(resolved, stored)) {
			writeAppearanceDocument(postType, resolved);
		}

		const layouts = getDefaultLayouts(config);
		const created = createAppearanceSession({
			defaultsView: getDefaultView(postType),
			capabilities: getFieldCapabilities({ postType, config }),
			stored: resolved,
			urlOwnsFilters: urlHasFilterParams(window.location.search),
			defaultFilters: getProviderDefaultFilters(),
			layouts,
		});

		let initial = created;
		const urlLayout = parseLayoutFromSearch(
			window.location.search,
			layouts
		);
		if (urlLayout && urlLayout !== created.view.type) {
			// Same transition as picking the layout from the DataViews menu.
			const { layout, ...viewWithoutLayout } = created.view;
			const result = transitionAppearanceSession(created, {
				...viewWithoutLayout,
				type: urlLayout,
				...layouts[urlLayout],
			});
			if (Object.prototype.hasOwnProperty.call(result, 'save')) {
				writeAppearanceDocument(postType, result.save);
			}
			initial = result.session;
		}

		const initialView = filterView(initial.view, null, postType);
		return initialView === initial.view
			? initial
			: transitionAppearanceSession(initial, initialView).session;
	});

	useEffect(() => {
		removeLayoutFromUrl();
	}, []);

	const onChangeView = useCallback(
		(nextViewOrUpdater) => {
			setSession((current) => {
				const proposed =
					typeof nextViewOrUpdater === 'function'
						? nextViewOrUpdater(current.view)
						: nextViewOrUpdater;
				const result = transitionAppearanceSession(
					current,
					filterView(proposed, current.view, postType)
				);
				if (Object.prototype.hasOwnProperty.call(result, 'save')) {
					writeAppearanceDocument(postType, result.save);
				}
				return result.session;
			});
		},
		[postType]
	);

	return {
		view: session.view,
		onChangeView,
	};
}

function getProviderDefaultFilters() {
	const workflows = window?.prcWpAdminDataview?.workflows?.enabled;
	if (workflows === true || workflows === 1 || workflows === '1') {
		return [
			{
				field: 'watchingOnly',
				operator: 'isAny',
				value: ['me'],
			},
		];
	}
	return [];
}
