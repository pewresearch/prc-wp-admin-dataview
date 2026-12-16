/**
 * DataViews first-visit training. PHP registers the module with
 * prc-wp-admin-training (`includes/class-training.php`), which loads this
 * script on a list and gives it the module session.
 */

/**
 * External Dependencies
 */
import { TrainingTour, mountTraining } from '@prc/training';

/**
 * Internal Dependencies
 */
import { STEPS } from './steps';

const MODULE_ID = 'prc-wp-admin-dataview/first-visit';

mountTraining(
	MODULE_ID,
	<TrainingTour
		moduleId={MODULE_ID}
		steps={STEPS}
		showBack={false}
		allowPause={false}
	/>
);
