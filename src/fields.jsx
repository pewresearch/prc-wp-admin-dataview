/**
 * WordPress Dependencies
 */
import { applyFilters } from '@wordpress/hooks';
import { __, _n, sprintf } from '@wordpress/i18n';
import {
	drafts,
	notAllowed,
	pending,
	published,
	scheduled,
} from '@wordpress/icons';

/**
 * PRC Dependencies
 */
import { StatusDotBadge, STATUS_DOT_COLORS } from '@prc/components';
import { TrainingAnchor } from '@prc/training';

/**
 * Internal Dependencies
 */
import { getEntityFields, mergeFields } from './entity-fields';
import { usePresenceEditorsContext } from './presence-context';
import { ANCHORS } from './training/anchors';
import { fetchTaxonomyTerms } from './utils/fetch-taxonomy-terms';
import { isCollectionList } from './utils/list-kind';
import { getStatusBadgeTone } from './utils/status-badge';

const STATUS_BADGE_COLORS = {
	publish: STATUS_DOT_COLORS.success,
	draft: STATUS_DOT_COLORS.neutral,
	future: STATUS_DOT_COLORS.warning,
	pending: STATUS_DOT_COLORS.warning,
	private: '#1d2327',
	trash: STATUS_DOT_COLORS.error,
};

const STATUS_BADGE_ICONS = {
	publish: published,
	draft: drafts,
	future: scheduled,
	pending,
	private: notAllowed,
};

const MAX_VISIBLE_AVATARS = 3;

function getLocalizedData() {
	return window?.prcWpAdminDataview || {};
}

/**
 * wp_localize_script stringifies booleans (`true` → `"1"`).
 *
 * @param {boolean|number|string} value Localized flag value.
 * @return {boolean} Whether the flag is truthy.
 */
export function isLocalizedFlag(value) {
	return value === true || value === 1 || value === '1';
}

export function supportsParentFamily(postType) {
	const boot = getLocalizedData();
	return (
		isLocalizedFlag(boot.supportsParentFamily) ||
		postType === 'post' ||
		boot.postType === 'post'
	);
}

const FAMILY_FIELD = 'parentFamily';
const ENUM_FIELD = 'parentPost';

const PARENT_POST_ELEMENTS = [
	{
		value: 'parent_posts',
		label: __('Parent Posts', 'prc-wp-admin-dataview'),
	},
	{
		value: 'child_posts',
		label: __('Child Posts', 'prc-wp-admin-dataview'),
	},
];

export function withoutParentFilters(filters = []) {
	return filters.filter(
		(filter) => filter.field !== FAMILY_FIELD && filter.field !== ENUM_FIELD
	);
}

export function applyParentFamilyFilter(view, parentId) {
	const parsed = Number.parseInt(parentId, 10);
	const nextFilters = withoutParentFilters(view.filters);

	if (Number.isInteger(parsed) && parsed > 0) {
		nextFilters.push({
			field: FAMILY_FIELD,
			operator: 'is',
			value: parsed,
		});
	}

	return {
		...view,
		page: 1,
		filters: nextFilters,
	};
}

function getStatusElements() {
	return (getLocalizedData().statuses || []).map((option) => ({
		value: option.value,
		label: option.label,
	}));
}

function getStatusLabel(value) {
	const match = (getLocalizedData().statuses || []).find(
		(option) => option.value === value
	);
	return match?.label || value || '—';
}

function StatusBadge({ status, label }) {
	const tone = getStatusBadgeTone(status);
	const color = STATUS_BADGE_COLORS[tone] || STATUS_DOT_COLORS.neutral;
	return (
		<StatusDotBadge
			label={label}
			color={color}
			icon={STATUS_BADGE_ICONS[tone]}
			className={`prc-wp-admin-dataview__status-badge prc-wp-admin-dataview__status-badge--${tone}`}
		/>
	);
}

function getTaxonomyEntries() {
	const taxonomies = getLocalizedData().taxonomies;
	if (!taxonomies || typeof taxonomies !== 'object') {
		return [];
	}
	return Object.entries(taxonomies).map(([fieldId, config]) => ({
		fieldId,
		taxonomy: config?.taxonomy || fieldId,
		label: config?.label || fieldId,
		defaultVisible: Boolean(config?.defaultVisible),
		isPrimaryFilter: isLocalizedFlag(config?.isPrimaryFilter),
	}));
}

function getTaxonomyLabel(item, fieldId) {
	const value = item?.[fieldId];
	return typeof value === 'string' ? value : '';
}

function getAuthorElements() {
	return (getLocalizedData().authors || []).map((option) => ({
		value: String(option.value),
		label: option.label,
	}));
}

function TruncateCell({ children, title }) {
	return (
		<span className="prc-wp-admin-dataview__truncate-cell" title={title}>
			{children}
		</span>
	);
}

function stopRowNav(event) {
	event?.stopPropagation?.();
}

function PresenceStack({ editors }) {
	const hasEditors = Boolean(editors?.length);
	const visible = hasEditors ? editors.slice(0, MAX_VISIBLE_AVATARS) : [];
	const overflow = hasEditors ? editors.length - visible.length : 0;
	const names = hasEditors
		? editors.map((editor) => editor.displayName).join(', ')
		: '';
	const ariaLabel = hasEditors
		? sprintf(
				/* translators: %s: comma-separated editor display names */
				_n(
					'%s is editing',
					'%s are editing',
					editors.length,
					'prc-wp-admin-dataview'
				),
				names
			)
		: __('No one else is editing', 'prc-wp-admin-dataview');

	return (
		<TrainingAnchor
			as="span"
			id={ANCHORS.presence}
			className={`prc-wp-admin-dataview__presence-stack${
				hasEditors ? '' : ' is-empty'
			}`}
			aria-label={ariaLabel}
			title={hasEditors ? names : undefined}
			role="img"
		>
			{visible.map((editor, index) =>
				editor.avatarUrl ? (
					<img
						key={editor.userId}
						src={editor.avatarUrl}
						alt=""
						width={24}
						height={24}
						title={editor.displayName}
						style={{ zIndex: visible.length - index }}
					/>
				) : (
					<span
						key={editor.userId}
						className="prc-wp-admin-dataview__presence-fallback"
						title={editor.displayName}
						style={{ zIndex: visible.length - index }}
					>
						{(editor.displayName || '?').charAt(0)}
					</span>
				)
			)}
			{overflow > 0 ? (
				<span
					className="prc-wp-admin-dataview__presence-overflow"
					style={{ zIndex: 0 }}
				>
					{sprintf(
						/* translators: %d: number of additional editors */
						__('+%d', 'prc-wp-admin-dataview'),
						overflow
					)}
				</span>
			) : null}
		</TrainingAnchor>
	);
}

function TitleCell({ item }) {
	const title = item.title || __('(no title)', 'prc-wp-admin-dataview');
	const isChild = Number(item.parentPostId) > 0;
	const titleClassName = `prc-wp-admin-dataview__title-text${
		isChild ? ' prc-wp-admin-dataview__child-title-text' : ''
	}`;

	// Rows with edit_url use renderItemLink, which places PresenceStack outside
	// the edit <a>. Keep presence here only for non-clickable rows.
	if (item.edit_url) {
		return (
			<span className={titleClassName} title={title}>
				{title}
			</span>
		);
	}

	return (
		<div className="prc-wp-admin-dataview__title-cell">
			<span className={titleClassName} title={title}>
				{title}
			</span>
			<TitlePresence item={item} />
		</div>
	);
}

/**
 * Active-editor avatars for a list row title.
 *
 * @param {Object} props      Component props.
 * @param {Object} props.item List row.
 * @return {Object|null} Presence stack.
 */
export function TitlePresence({ item }) {
	const editorsByPostId = usePresenceEditorsContext();
	const editors = editorsByPostId?.get?.(Number(item.id)) || [];
	return <PresenceStack editors={editors} />;
}

/**
 * Build a DataViews `renderItemLink` that keeps presence avatars outside the
 * edit anchor (ItemClickWrapper wraps the full title field render output).
 *
 * @param {(item: Object) => Array} getEditors Editors for a list row.
 * @return {(props: Object) => Object} renderItemLink callback.
 */
export function createItemLinkRenderer(getEditors) {
	return function renderItemLink({ item, children, className, ...props }) {
		const isTitleLink =
			typeof className === 'string' &&
			className.includes('dataviews-title-field');

		if (!isTitleLink) {
			return (
				<a href={item.edit_url} className={className} {...props}>
					{children}
				</a>
			);
		}

		return (
			<span className="prc-wp-admin-dataview__title-cell">
				<a href={item.edit_url} className={className} {...props}>
					{children}
				</a>
				<PresenceStack editors={getEditors(item) || []} />
			</span>
		);
	};
}

function FeaturedImageField({ item }) {
	const url = item?.featuredImage || '';

	if (url) {
		return (
			<img
				className="prc-wp-admin-dataview__featured-image"
				src={url}
				alt=""
				loading="lazy"
				decoding="async"
			/>
		);
	}

	return (
		<div
			className="prc-wp-admin-dataview__featured-image prc-wp-admin-dataview__featured-image--empty"
			aria-hidden="true"
		/>
	);
}

export function getDefaultVisibleFields() {
	const boot = getLocalizedData();
	// Omit `title`: it is view.titleField (primary column). Including it here
	// duplicates the Title column in the table.
	const fields = isCollectionList(boot) ? [] : ['status', 'author', 'date'];
	for (const entry of getTaxonomyEntries()) {
		if (entry.defaultVisible && !fields.includes(entry.fieldId)) {
			fields.push(entry.fieldId);
		}
	}
	return applyFilters(
		'prcWpAdminDataview.defaultVisibleFields',
		fields,
		boot
	);
}

/**
 * Build appearance capabilities from the live provider field registry.
 *
 * @param {Object} options          Field options.
 * @param {string} options.postType Post type.
 * @param {Object} options.config   List config.
 * @return {{knownIds: Set<string>, sortableIds: Set<string>}} Capabilities.
 */
export function getFieldCapabilities({ postType, config }) {
	const fields = getFields({ postType, config });
	return {
		knownIds: new Set(fields.map((field) => field.id)),
		sortableIds: new Set(
			fields
				.filter((field) => field.enableSorting !== false)
				.map((field) => field.id)
		),
	};
}

export default function getFields({ postType, config, onFilterByParent }) {
	const titleField = {
		id: 'title',
		label: __('Title', 'prc-wp-admin-dataview'),
		type: 'text',
		enableHiding: false,
		enableSorting: true,
		enableGlobalSearch: true,
		getValue: ({ item }) => item.title || '',
		render: ({ item }) => <TitleCell item={item} />,
	};

	if (isCollectionList()) {
		return applyFilters(
			'prcWpAdminDataview.fields',
			mergeFields([titleField], getEntityFields()),
			{
				postType,
				config,
			}
		);
	}

	const authorElements = getAuthorElements();
	const baseFields = [
		{
			id: 'featuredImage',
			label: __('Featured Image', 'prc-wp-admin-dataview'),
			enableSorting: false,
			enableHiding: true,
			filterBy: false,
			readOnly: true,
			getValue: ({ item }) => item.featuredImage || '',
			render: ({ item }) => <FeaturedImageField item={item} />,
		},
		titleField,
		{
			id: 'status',
			label: __('Status', 'prc-wp-admin-dataview'),
			type: 'text',
			elements: getStatusElements(),
			filterBy: {
				operators: ['isAny', 'isNone'],
				isPrimary: true,
			},
			enableSorting: false,
			getValue: ({ item }) => item.status || '',
			render: ({ item }) => (
				<StatusBadge
					status={item.status}
					label={getStatusLabel(item.status)}
				/>
			),
		},
		{
			id: 'author',
			label: __('Author', 'prc-wp-admin-dataview'),
			type: 'text',
			readOnly: true,
			enableSorting: true,
			elements: authorElements,
			filterBy:
				authorElements.length > 0
					? { operators: ['isAny', 'isNone'] }
					: false,
			getValue: ({ item }) => {
				const id = Number(item.authorId);
				return Number.isInteger(id) && id > 0 ? String(id) : '';
			},
			render: ({ item }) => item.author || '—',
		},
		{
			id: 'date',
			label: __('Date', 'prc-wp-admin-dataview'),
			type: 'date',
			readOnly: true,
			enableSorting: true,
			filterBy: {
				operators: ['on', 'before', 'after', 'between'],
			},
			getValue: ({ item }) => item.date || '',
			render: ({ item }) => {
				if (!item.date) {
					return '—';
				}
				return new Date(item.date).toLocaleString();
			},
		},
	];

	if (supportsParentFamily(postType)) {
		baseFields.push({
			id: 'parentPost',
			label: __('Parent', 'prc-wp-admin-dataview'),
			type: 'text',
			readOnly: true,
			enableSorting: false,
			elements: postType === 'post' ? PARENT_POST_ELEMENTS : undefined,
			filterBy:
				postType === 'post'
					? { operators: ['is'], isPrimary: true }
					: false,
			getValue: ({ item }) => item.parentPostTitle || '',
			render: ({ item }) => {
				if (!item.parentPostId) {
					return __('None', 'prc-wp-admin-dataview');
				}
				const label = item.parentPostTitle || `#${item.parentPostId}`;
				if (!onFilterByParent) {
					return label;
				}
				return (
					<button
						type="button"
						className="prc-wp-admin-dataview__parent-filter-link"
						onClick={(event) => {
							stopRowNav(event);
							onFilterByParent(item.parentPostId);
						}}
						onKeyDown={stopRowNav}
					>
						{label}
					</button>
				);
			},
		});

		baseFields.push({
			id: 'parentFamily',
			label: __('Parent ID', 'prc-wp-admin-dataview'),
			type: 'integer',
			readOnly: true,
			enableSorting: false,
			enableHiding: false,
			filterBy: { operators: ['is'] },
			format: { separatorThousand: '' },
			getValue: ({ item }) => item.parentPostId ?? 0,
		});
	}

	if (getLocalizedData().presence?.enabled) {
		baseFields.push({
			id: 'activeEditors',
			label: __('Active editors', 'prc-wp-admin-dataview'),
			readOnly: true,
			elements: [
				{
					value: 'active',
					label: __(
						'Currently being edited',
						'prc-wp-admin-dataview'
					),
				},
			],
			filterBy: {
				operators: ['isAny'],
				isPrimary: true,
			},
			enableSorting: false,
			enableHiding: true,
			getValue: () => '',
			render: () => null,
		});
	}

	for (const entry of getTaxonomyEntries()) {
		baseFields.push({
			id: entry.fieldId,
			label: entry.label,
			readOnly: true,
			filterBy: {
				operators: ['isAny'],
				isPrimary: entry.isPrimaryFilter,
			},
			getElements: () => fetchTaxonomyTerms(entry.taxonomy, postType),
			enableSorting: false,
			getValue: ({ item }) => getTaxonomyLabel(item, entry.fieldId),
			render: ({ item }) => {
				const label = getTaxonomyLabel(item, entry.fieldId);
				return (
					<TruncateCell title={label || undefined}>
						{label || '—'}
					</TruncateCell>
				);
			},
		});
	}

	baseFields.push({
		id: 'id',
		label: __('ID', 'prc-wp-admin-dataview'),
		type: 'integer',
		readOnly: true,
		enableSorting: true,
		getValue: ({ item }) => item.id,
	});

	return applyFilters(
		'prcWpAdminDataview.fields',
		mergeFields(baseFields, getEntityFields()),
		{
			postType,
			config,
		}
	);
}
