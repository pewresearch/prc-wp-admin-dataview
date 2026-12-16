<?php
/**
 * DataViews first-visit training module.
 *
 * @package PRC\Platform\Wp_Admin_Dataview
 */

declare( strict_types=1 );

namespace PRC\Platform\Wp_Admin_Dataview;

/**
 * Soft-depends on prc-wp-admin-training through its register action. The
 * steps are in `src/training/`, on the `@prc/training` package.
 */
class Training {
	public const MODULE_ID     = 'prc-wp-admin-dataview/first-visit';
	public const SCRIPT_HANDLE = 'prc-wp-admin-dataview-training';

	/**
	 * List registry.
	 *
	 * @var List_Registry
	 */
	private List_Registry $lists;

	/**
	 * Constructor.
	 *
	 * @param Loader        $loader Loader.
	 * @param List_Registry $lists  List registry.
	 */
	public function __construct( $loader, List_Registry $lists ) {
		$this->lists = $lists;
		$loader->add_action( 'prc_wp_admin_training_register_modules', $this, 'register_module' );
		$loader->add_action( 'admin_enqueue_scripts', $this, 'register_script' );
	}

	/**
	 * Register the DataViews first-visit module.
	 *
	 * @hook prc_wp_admin_training_register_modules
	 *
	 * @param object $registry Training module registry.
	 */
	public function register_module( $registry ): void {
		if ( ! is_object( $registry ) || ! method_exists( $registry, 'register' ) ) {
			return;
		}

		$registry->register( $this->module_config() );
	}

	/**
	 * Module definition. It runs the first time a user opens a list.
	 *
	 * @return array<string, mixed>
	 */
	public function module_config(): array {
		return array(
			'id'         => self::MODULE_ID,
			'title'      => __( 'Using the new lists', 'prc-wp-admin-dataview' ),
			'version'    => 1,
			'capability' => 'edit_posts',
			'screens'    => $this->screens(),
			'script'     => self::SCRIPT_HANDLE,
			'autoStart'  => true,
		);
	}

	/**
	 * Register the training script. prc-wp-admin-training loads it on a list.
	 *
	 * @hook admin_enqueue_scripts
	 */
	public function register_script(): void {
		$asset_file = PRC_WP_ADMIN_DATAVIEW_DIR . '/build/training/index.asset.php';
		if ( ! file_exists( $asset_file ) ) {
			return;
		}

		$asset = include $asset_file;
		wp_register_script(
			self::SCRIPT_HANDLE,
			plugins_url( 'build/training/index.js', PRC_WP_ADMIN_DATAVIEW_FILE ),
			(array) ( $asset['dependencies'] ?? array() ),
			(string) ( $asset['version'] ?? PRC_WP_ADMIN_DATAVIEW_VERSION ),
			true
		);
		wp_set_script_translations( self::SCRIPT_HANDLE, 'prc-wp-admin-dataview' );
	}

	/**
	 * Page slugs for every registered list.
	 *
	 * @return array<int, array<string, string>>
	 */
	private function screens(): array {
		$screens = array();
		foreach ( $this->lists->all() as $config ) {
			$page_slug = isset( $config['pageSlug'] ) ? sanitize_key( (string) $config['pageSlug'] ) : '';
			if ( '' === $page_slug ) {
				continue;
			}
			$screens[] = array(
				'kind'     => 'pageSlug',
				'pageSlug' => $page_slug,
			);
		}

		if ( array() === $screens ) {
			$screens[] = array(
				'kind'     => 'pageSlug',
				'pageSlug' => 'prc-wp-admin-dataview-post',
			);
		}

		return $screens;
	}
}
