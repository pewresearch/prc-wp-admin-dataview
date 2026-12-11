/**
 * WordPress Dependencies
 */
import { DataForm } from '@wordpress/dataviews/wp';
import { createRoot, useEffect, useState } from '@wordpress/element';

/**
 * Internal Dependencies
 */
import App from './app';
import { hasLoadedEntityFields, loadEntityFields } from './entity-fields';
import './style.scss';

export {
	emitPageExtra,
	HeaderActionsFill,
	PageExtrasFill,
	subscribePageExtra,
} from './slots';

const entityFieldsLoad = loadEntityFields(window.prcWpAdminDataview);

const loadingHeading = document.querySelector(
	'.prc-wp-admin-dataview__placeholder-heading'
)?.textContent;

function LoadingPlaceholder() {
	return (
		<div
			className="prc-wp-admin-dataview prc-wp-admin-dataview--placeholder"
			role="status"
			aria-busy="true"
			aria-live="polite"
		>
			<h1 className="prc-wp-admin-dataview__placeholder-heading">
				{loadingHeading}
			</h1>
		</div>
	);
}

function ListStage() {
	const [ready, setReady] = useState(hasLoadedEntityFields);

	useEffect(() => {
		if (!ready) {
			entityFieldsLoad.then(() => setReady(true));
		}
	}, [ready]);

	return ready ? <App /> : <LoadingPlaceholder />;
}

window.prcWpAdminDataviewsWp = { DataForm };
window.prcWpAdminDataviewListStage = ListStage;

document.addEventListener('DOMContentLoaded', () => {
	const container = document.getElementById('prc-wp-admin-dataview');
	if (!container) {
		return;
	}
	if (container.classList.contains('boot-layout-container')) {
		return;
	}
	const root = createRoot(container);
	root.render(<ListStage />);
});
