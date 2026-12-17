/**
 * WordPress Dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal Dependencies
 */
import { ANCHORS } from './anchors';

/**
 * Steps of the "Using the new lists" module. It runs the first time a user
 * opens a DataViews list.
 *
 * Steps on controls that `@wordpress/dataviews` renders (View options, the
 * view config, Add filter, the filter bar) keep selectors: this plugin does
 * not render that markup, so it cannot add anchors to it.
 */
export const STEPS = [
	{
		id: 'dataviews-header',
		title: __('This is the new list', 'prc-wp-admin-dataview'),
		description: __(
			'This list replaced the classic table. Switch between table, grid, and list in View options.',
			'prc-wp-admin-dataview'
		),
		anchor: ANCHORS.header,
		side: 'bottom',
	},
	{
		id: 'dataviews-view-options',
		title: __('Open View options', 'prc-wp-admin-dataview'),
		description: __(
			'Open View options to add or remove columns and change the layout.',
			'prc-wp-admin-dataview'
		),
		selector: 'button[aria-label="View options"]',
		waitMs: 8000,
		advanceOnClick: true,
		side: 'bottom',
	},
	{
		id: 'dataviews-columns',
		title: __('Choose columns', 'prc-wp-admin-dataview'),
		description: __(
			'Use Properties to show or hide columns. Your choices stay with your account.',
			'prc-wp-admin-dataview'
		),
		selector: '.dataviews-view-config',
		clickOnNext:
			'.dataviews-view-config__toggle-wrapper button[aria-expanded="true"]',
		side: 'left',
	},
	{
		id: 'dataviews-add-filter',
		title: __('Filter the list', 'prc-wp-admin-dataview'),
		description: __(
			'Add a filter to narrow the list by status, author, or other fields.',
			'prc-wp-admin-dataview'
		),
		selector:
			'button[aria-label="Add filter"], button[aria-label="Filter"]',
		advanceOnClick: true,
		side: 'bottom',
	},
	{
		id: 'dataviews-filters',
		title: __('Active editors and Working on', 'prc-wp-admin-dataview'),
		description: __(
			'Active editors shows people in a post now. Working on shows posts you watch in publish workflows.',
			'prc-wp-admin-dataview'
		),
		selector: '.dataviews-filters__container, .dataviews-filters',
		side: 'bottom',
	},
	{
		id: 'dataviews-presence',
		title: __('Who is editing', 'prc-wp-admin-dataview'),
		description: __(
			'Avatars show who is in the post now. An empty stack means no one else is editing.',
			'prc-wp-admin-dataview'
		),
		anchor: ANCHORS.presence,
		side: 'left',
	},
	{
		id: 'dataviews-saved-filters',
		title: __('Save a filter set', 'prc-wp-admin-dataview'),
		description: __(
			'Save the current filters and reuse that set later from this control.',
			'prc-wp-admin-dataview'
		),
		anchor: ANCHORS.savedFilters,
		side: 'bottom',
	},
];
