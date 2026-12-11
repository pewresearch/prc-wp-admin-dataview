<?php
/**
 * Bridge from shell lists to the WordPress Entity Fields API.
 *
 * @package PRC\Platform\Wp_Admin_Dataview
 */

namespace PRC\Platform\Wp_Admin_Dataview;

/**
 * Registers list field definitions under the `prcAdminList` entity kind.
 *
 * With the Entity Fields API (WP 7.2 / Gutenberg 24.3+), definitions go to the
 * core registry. Without it, they go to an in-memory registry with the same
 * rules, so boot data is identical either way. Read only after `init` has
 * completed: the core registry refuses earlier reads and stays frozen once read.
 */
class Entity_Fields_Bridge {
	public const KIND = 'prcAdminList';

	/**
	 * Fallback definitions, as list id => field id => definition.
	 *
	 * @var array<string, array<string, array<string, mixed>>>
	 */
	private static array $fields = array();

	/**
	 * Fallback script modules, as list id => module id => field ids.
	 *
	 * @var array<string, array<string, string[]>>
	 */
	private static array $modules = array();

	/**
	 * Whether the fallback registry has fired the register action.
	 *
	 * @var bool
	 */
	private static bool $initialized = false;

	/**
	 * Hook the register action onto the core registry's init.
	 *
	 * @param Loader $loader Loader.
	 */
	public static function init( $loader ): void {
		$loader->add_action( 'wp_entity_fields_api_init', self::class, 'fire_register_fields' );
	}

	/**
	 * Let domain plugins declare list fields.
	 *
	 * @hook wp_entity_fields_api_init
	 */
	public static function fire_register_fields(): void {
		/**
		 * Declare field definitions for shell lists.
		 *
		 * @param Entity_Fields_Bridge $fields Bridge to register on.
		 */
		do_action( Provider_Registry::ACTION_REGISTER_FIELDS, new self() );
	}

	/**
	 * Register field definitions for a list.
	 *
	 * The first registration of a field id wins. Do not put user lists,
	 * counts, or secrets in `elements`: `/wp/v2/entity-fields` shows them to
	 * every `edit_posts` user.
	 *
	 * @param string            $origin        Plugin slug.
	 * @param string            $list_id       List id (post type or collection id).
	 * @param array<int, array> $fields        Field definitions, each with an `id`.
	 * @param string|null       $script_module Script module id whose default export maps field ids to JS parts.
	 * @return string[] Ids registered by this call.
	 */
	public function register( string $origin, string $list_id, array $fields, ?string $script_module = null ): array {
		if ( function_exists( 'wp_register_entity_fields' ) ) {
			return wp_register_entity_fields( $origin, self::KIND, $list_id, $fields, $script_module );
		}

		$ids = array();
		foreach ( $fields as $field ) {
			$id = is_array( $field ) ? ( $field['id'] ?? null ) : null;
			if ( ! is_string( $id ) || '' === $id || isset( self::$fields[ $list_id ][ $id ] ) ) {
				continue;
			}
			self::$fields[ $list_id ][ $id ] = array_merge(
				$field,
				array(
					'origin' => array(
						'registeredBy' => $origin,
						'updatedBy'    => array(),
					),
				)
			);

			$ids[] = $id;
		}

		if ( null !== $script_module && $ids ) {
			self::$modules[ $list_id ][ $script_module ] = array_merge( self::$modules[ $list_id ][ $script_module ] ?? array(), $ids );
		}

		return $ids;
	}

	/**
	 * Field definitions registered for a list, in registration order.
	 *
	 * @param string $list_id List id.
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_fields( string $list_id ): array {
		if ( function_exists( 'wp_get_registered_entity_fields' ) ) {
			return wp_get_registered_entity_fields( self::KIND, $list_id );
		}

		self::initialize();
		return array_values( self::$fields[ $list_id ] ?? array() );
	}

	/**
	 * Script modules registered for a list, in registration order.
	 *
	 * @param string $list_id List id.
	 * @return array<int, array{id: string, fields: string[]}>
	 */
	public static function get_modules( string $list_id ): array {
		if ( function_exists( 'wp_get_registered_entity_field_modules' ) ) {
			return wp_get_registered_entity_field_modules( self::KIND, $list_id );
		}

		self::initialize();
		$modules = array();
		foreach ( self::$modules[ $list_id ] ?? array() as $id => $field_ids ) {
			$modules[] = array(
				'id'     => (string) $id,
				'fields' => $field_ids,
			);
		}
		return $modules;
	}

	/**
	 * Boot data for `window.prcWpAdminDataview.entityFields`.
	 *
	 * @param string $list_id List id.
	 * @return array{fields: array<int, array<string, mixed>>, modules: array<int, array{id: string, fields: string[]}>}
	 */
	public static function for_client( string $list_id ): array {
		return array(
			'fields'  => self::get_fields( $list_id ),
			'modules' => self::get_modules( $list_id ),
		);
	}

	/**
	 * Fire the register action on the first fallback read.
	 */
	private static function initialize(): void {
		if ( self::$initialized ) {
			return;
		}
		self::$initialized = true;
		self::fire_register_fields();
	}
}
