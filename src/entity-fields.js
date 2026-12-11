/**
 * Field definitions declared in PHP through the Entity Fields bridge, with
 * their JS parts merged in from script modules.
 *
 * Boot data: `entityFields = { fields: Field[], modules: { id, fields }[] }`.
 * A module's default export maps field ids to partial fields
 * (`{ quizType: { render } }`).
 */

/* global globalThis */

let loaded = null;

/**
 * Import the field modules and merge their parts into the server fields.
 *
 * Modules apply in server order once all settle, so a later module wins no
 * matter which loads first. A module only touches the field ids the server
 * lists for it. A module that fails to load is skipped; its fields keep
 * their server data.
 *
 * @param {Object}                     boot           Localized shell data.
 * @param {(id: string) => Promise<*>} [importModule] Script module importer.
 * @return {Promise<Array>} Merged fields, in server order.
 */
export function loadEntityFields(
	boot,
	importModule = (id) => import(/* webpackIgnore: true */ id)
) {
	const { fields = [], modules = [] } = boot?.entityFields || {};
	if (modules.length === 0) {
		loaded = fields;
		return Promise.resolve(loaded);
	}

	return Promise.allSettled(modules.map(({ id }) => importModule(id))).then(
		(results) => {
			const partsById = new Map();
			results.forEach((result, index) => {
				const { id, fields: fieldIds = [] } = modules[index];
				if (result.status === 'rejected') {
					// eslint-disable-next-line no-console
					console.warn(
						`Could not load the field module ${id}.`,
						result.reason
					);
					return;
				}
				const parts = result.value?.default || {};
				for (const fieldId of fieldIds) {
					if (parts[fieldId]) {
						partsById.set(fieldId, {
							...partsById.get(fieldId),
							...parts[fieldId],
						});
					}
				}
			});
			loaded = fields.map((field) => ({
				...field,
				...partsById.get(field.id),
			}));
			return loaded;
		}
	);
}

/**
 * Whether `loadEntityFields()` has settled. True right away when boot data
 * lists no modules.
 *
 * @return {boolean} True once merged fields are available.
 */
export function hasLoadedEntityFields() {
	return loaded !== null;
}

/**
 * Merged fields, or the raw server definitions before the load settles.
 *
 * @return {Array} Entity fields for the current list.
 */
export function getEntityFields() {
	return (
		loaded ??
		globalThis.window?.prcWpAdminDataview?.entityFields?.fields ??
		[]
	);
}

/**
 * Merge entity fields into shell fields.
 *
 * An entity field with a shell field's id merges onto it. Any other entity
 * field is appended, in server order.
 *
 * @param {Array} base   Shell fields.
 * @param {Array} entity Entity fields.
 * @return {Array} Fields.
 */
export function mergeFields(base, entity) {
	const entityById = new Map(entity.map((field) => [field.id, field]));
	const baseIds = new Set(base.map((field) => field.id));
	return [
		...base.map((field) => ({ ...field, ...entityById.get(field.id) })),
		...entity.filter((field) => !baseIds.has(field.id)),
	];
}
