/**
 * DataViews deprecated `isNotAll` as an alias of `isNone`. Stored views,
 * saved presets, and bookmarked URLs can still carry the old name.
 */
const OPERATOR_ALIASES = {
	isNotAll: 'isNone',
};

/**
 * @param {string} operator Raw operator.
 * @return {string} Current DataViews operator name.
 */
export function normalizeFilterOperator(operator) {
	return OPERATOR_ALIASES[operator] ?? operator;
}
