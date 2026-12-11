# @prc/wp-admin-dataview

## 1.5.0

### Minor Changes

- 645d87b: Shared DataViews lists can now offer the DataViews "Activity" layout: a timeline of items with the title, an optional description line, and the visible fields underneath. A list opts in with an `activity` entry in its list config (`true`, or `array( 'descriptionField' => '<field id>' )`). All Posts and email Campaigns turn it on; Campaigns shows the subject line under each title. The chosen layout is saved with the rest of the list appearance, and a `layout=<type>` query arg opens a list in that layout. A saved layout that a list does not offer falls back to the default.
- 6528831: Plugins can now declare DataViews list fields once in PHP on the `prc_wp_admin_dataview_register_fields` action. The shell registers them with the WordPress Entity Fields API under the `prcAdminList` kind, inlines them into its boot data, and merges `render` and other JS parts from script modules, with a built-in registry that gives the same result when the API is missing.

### Patch Changes

- c4ed0fa: Admin lists, data forms, and settings screens now run on DataViews 22.1, the version that ships with Gutenberg 24.5. Row and bulk actions in admin lists show text labels such as "Edit" and "Move to trash" instead of icons.
- 5fe6ee3: The Date filter smoke test now picks the "After" operator through the DataViews 22.1 "Conditions" listbox instead of a native select. The filter itself is unchanged.
- 8c9c2fc: Admin lists no longer offer the deprecated "is not all of" filter operator. Stored views, saved filter presets, and bookmarked list URLs that still use it now load as "is none of", which DataViews treats as the same filter.
- Updated dependencies [c4ed0fa]
    - @prc/components@1.3.5

## 1.3.2

### Patch Changes

- 1d96db5: These plugins now require the renamed PRC Shared plugin, `prc-shared`, instead of `prc-scripts`.
