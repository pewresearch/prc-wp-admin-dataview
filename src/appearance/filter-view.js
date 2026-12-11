/**
 * WordPress Dependencies
 */
import { applyFilters } from '@wordpress/hooks';

/**
 * Let a list provider adjust a view before it is applied, for example to
 * keep only the filters its endpoint accepts. Providers return the same
 * object when nothing changes.
 *
 * @param {Object}      view         Proposed view.
 * @param {Object|null} previousView Current view, or null on first load.
 * @param {string}      postType     List id.
 * @return {Object} View to apply.
 */
export default function filterView(view, previousView, postType) {
	return applyFilters('prcWpAdminDataview.view', view, {
		previousView,
		postType,
	});
}
