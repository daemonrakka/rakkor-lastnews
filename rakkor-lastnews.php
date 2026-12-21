<?php
/**
 * Plugin Name: Rakkor - LastNews
 * Plugin URI: https://lynxhub.cloud
 * Description: Extension modulaire pour Rakkor affichant les articles en grille personnalisable (1 à 5 colonnes, 1 à 30 articles, Derniers articles ou Catégorie), avec Titre et Description RichText, bouton de tri par date optionnel et date au-dessus de chaque carte.
 * Version: 1.1.0
 * Requires at least: 6.2
 * Requires PHP: 8.0
 * Requires Plugins: rakkor
 * Author: Lynxhub
 * Author URI: https://lynxhub.cloud
 * License: GPL v2 or later
 * Text Domain: rakkor-lastnews
 *
 * @package Rakkor_LastNews
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'RAKKOR_LASTNEWS_VERSION', '1.1.0' );
define( 'RAKKOR_LASTNEWS_URL', plugin_dir_url( __FILE__ ) );

class Rakkor_LastNews_Addon {

	const WIDGET_TYPE = 'lastnews';

	/**
	 * Hook into Rakkor Core.
	 */
	public static function init() {
		add_action( 'rakkor_loaded', array( __CLASS__, 'register_with_rakkor' ) );
		add_action( 'admin_notices', array( __CLASS__, 'maybe_show_dependency_notice' ) );
	}

	/**
	 * Admin warning if Rakkor Core is not active.
	 */
	public static function maybe_show_dependency_notice() {
		if ( defined( 'RAKKOR_VERSION' ) || ! current_user_can( 'activate_plugins' ) ) {
			return;
		}
		echo '<div class="notice notice-warning"><p><strong>Rakkor - LastNews</strong> nécessite l’extension principale <strong>Rakkor (v2.0+)</strong> pour fonctionner.</p></div>';
	}

	/**
	 * Register widget hooks on Rakkor Core.
	 */
	public static function register_with_rakkor() {
		add_filter( 'rakkor_allowed_widgets', array( __CLASS__, 'add_widget_type' ) );
		add_filter( 'rakkor_sanitize_widget_content', array( __CLASS__, 'sanitize_widget_content' ), 10, 3 );
		add_filter( 'rakkor_render_widget', array( __CLASS__, 'render_widget' ), 10, 3 );
		add_action( 'rakkor_enqueue_layout_assets', array( __CLASS__, 'enqueue_for_layout' ) );
		add_action( 'rakkor_enqueue_editor_assets', array( __CLASS__, 'enqueue_editor_assets' ) );
	}

	public static function add_widget_type( array $widgets ) {
		if ( ! in_array( self::WIDGET_TYPE, $widgets, true ) ) {
			$widgets[] = self::WIDGET_TYPE;
		}
		return $widgets;
	}

	/**
	 * Strict HTML whitelist for RichText title & description.
	 *
	 * @return array
	 */
	public static function get_allowed_richtext_html() {
		return array(
			'p'      => array( 'style' => true ),
			'div'    => array( 'style' => true ),
			'br'     => array(),
			'h1'     => array( 'style' => true ),
			'h2'     => array( 'style' => true ),
			'h3'     => array( 'style' => true ),
			'h4'     => array( 'style' => true ),
			'h5'     => array( 'style' => true ),
			'h6'     => array( 'style' => true ),
			'strong' => array( 'style' => true ),
			'b'      => array( 'style' => true ),
			'em'     => array( 'style' => true ),
			'i'      => array( 'style' => true ),
			'u'      => array( 'style' => true ),
			's'      => array( 'style' => true ),
			'span'   => array( 'style' => true ),
			'font'   => array( 'color' => true, 'size' => true, 'style' => true ),
			'ul'         => array( 'style' => true ),
			'ol'         => array( 'style' => true ),
			'li'         => array( 'style' => true ),
			'blockquote' => array( 'style' => true ),
			'hr'         => array( 'style' => true ),
			'a'          => array(
				'href'   => true,
				'target' => true,
				'rel'    => true,
				'style'  => true,
			),
		);
	}

	/**
	 * Sanitize RichText HTML safely.
	 *
	 * @param mixed $raw Raw HTML string.
	 * @return string
	 */
	public static function sanitize_richtext( $raw ) {
		$str = (string) $raw;
		if ( '' === trim( $str ) ) {
			return '';
		}
		if ( function_exists( 'wp_kses' ) ) {
			return trim( wp_kses( $str, self::get_allowed_richtext_html() ) );
		}
		return trim( strip_tags( $str, '<p><div><br><h1><h2><h3><h4><h5><h6><strong><b><em><i><u><s><span><font><ul><ol><li><a>' ) );
	}

	public static function sanitize_widget_content( $content, $type, $raw ) {
		if ( self::WIDGET_TYPE !== $type ) {
			return $content;
		}
		return self::sanitize_content( is_array( $raw ) ? $raw : array() );
	}

	/**
	 * Sanitize LastNews widget settings.
	 *
	 * @param array $raw Raw content.
	 * @return array
	 */
	public static function sanitize_content( array $raw ) {
		$source_raw = isset( $raw['source'] ) ? sanitize_title( (string) $raw['source'] ) : 'latest';
		$source     = '' !== $source_raw ? $source_raw : 'latest';

		$count   = isset( $raw['count'] ) ? max( 1, min( 30, absint( $raw['count'] ) ) ) : 6;
		$columns = isset( $raw['columns'] ) ? max( 1, min( 5, absint( $raw['columns'] ) ) ) : 3;

		return array(
			'title'          => self::sanitize_richtext( $raw['title'] ?? '<h2>Dernières actualités</h2>' ),
			'description'    => self::sanitize_richtext( $raw['description'] ?? '' ),
			'showSortButton' => isset( $raw['showSortButton'] ) ? (bool) $raw['showSortButton'] : true,
			'source'         => $source, // 'latest' or category slug.
			'count'          => $count,  // 1..30.
			'columns'        => $columns, // 1..5.
		);
	}

	/**
	 * Enqueue editor CSS & JS add-on.
	 */
	public static function enqueue_editor_assets() {
		if ( function_exists( 'wp_enqueue_editor' ) ) {
			wp_enqueue_editor();
		}

		wp_enqueue_style(
			'rakkor-lastnews-frontend',
			RAKKOR_LASTNEWS_URL . 'assets/css/lastnews.css',
			array( 'rakkor-editor' ),
			RAKKOR_LASTNEWS_VERSION
		);

		wp_enqueue_style(
			'rakkor-lastnews-editor-css',
			RAKKOR_LASTNEWS_URL . 'assets/css/editor-addon.css',
			array( 'rakkor-editor' ),
			RAKKOR_LASTNEWS_VERSION
		);

		wp_enqueue_script(
			'rakkor-lastnews-editor',
			RAKKOR_LASTNEWS_URL . 'assets/js/editor-addon.js',
			array( 'rakkor-editor', 'wp-editor' ),
			RAKKOR_LASTNEWS_VERSION,
			true
		);
	}

	/**
	 * Conditionally enqueue frontend CSS (and tiny sort JS ONLY when sort button is enabled).
	 *
	 * @param bool $need_sort_js Whether sort button is enabled.
	 */
	public static function enqueue_frontend_assets( $need_sort_js = false ) {
		if ( ! function_exists( 'wp_enqueue_style' ) ) {
			return;
		}

		wp_enqueue_style(
			'rakkor-lastnews-frontend',
			RAKKOR_LASTNEWS_URL . 'assets/css/lastnews.css',
			array( 'rakkor-frontend' ),
			RAKKOR_LASTNEWS_VERSION
		);

		if ( $need_sort_js ) {
			wp_enqueue_script(
				'rakkor-lastnews-sort',
				RAKKOR_LASTNEWS_URL . 'assets/js/lastnews.js',
				array(),
				RAKKOR_LASTNEWS_VERSION,
				array(
					'in_footer' => true,
					'strategy'  => 'defer',
				)
			);
		}
	}

	/**
	 * Scan layout and enqueue assets only if LastNews is present.
	 *
	 * @param array $layout Sanitized Rakkor layout.
	 */
	public static function enqueue_for_layout( array $layout ) {
		$found     = false;
		$need_sort = false;

		if ( empty( $layout['sections'] ) || ! is_array( $layout['sections'] ) ) {
			return;
		}

		foreach ( $layout['sections'] as $section ) {
			foreach ( ( $section['columns'] ?? array() ) as $col ) {
				foreach ( ( $col['widgets'] ?? array() ) as $w ) {
					if ( isset( $w['type'] ) && self::WIDGET_TYPE === $w['type'] ) {
						$found = true;
						$c     = self::sanitize_content( $w['content'] ?? array() );
						if ( $c['showSortButton'] ) {
							$need_sort = true;
						}
					}
				}
			}
		}

		if ( $found ) {
			self::enqueue_frontend_assets( $need_sort );
		}
	}

	/**
	 * Render LastNews widget HTML.
	 *
	 * @param string $html   Existing HTML.
	 * @param string $type   Widget type.
	 * @param array  $widget Widget data.
	 * @return string
	 */
	public static function render_widget( $html, $type, array $widget ) {
		if ( self::WIDGET_TYPE !== $type ) {
			return $html;
		}

		$c = self::sanitize_content( $widget['content'] ?? array() );
		self::enqueue_frontend_assets( $c['showSortButton'] );

		$query_args = array(
			'post_type'           => 'post',
			'post_status'         => 'publish',
			'posts_per_page'      => $c['count'],
			'orderby'             => 'date',
			'order'               => 'DESC',
			'ignore_sticky_posts' => true,
		);

		if ( 'latest' !== $c['source'] ) {
			$query_args['category_name'] = $c['source'];
		}

		$query = new WP_Query( $query_args );

		$out  = '<div class="rk-lastnews" data-rk-lastnews="1" data-order="desc" style="--rk-ln-cols:' . absint( $c['columns'] ) . ';">';

		// Header: RichText Title + Optional Sort Button on the same row, then optional Description below.
		$has_title = '' !== trim( $c['title'] );
		$has_desc  = '' !== trim( $c['description'] );

		if ( $has_title || $c['showSortButton'] || $has_desc ) {
			$out .= '<div class="rk-ln-header">';
			$out .= '<div class="rk-ln-header__top">';
			$out .= '<div class="rk-ln-header__title">' . ( $has_title ? self::sanitize_richtext( $c['title'] ) : '' ) . '</div>';

			if ( $c['showSortButton'] ) {
				$out .= sprintf(
					'<button type="button" class="rk-ln-sort-btn" data-rk-ln-sort aria-label="%s" data-label-desc="%s" data-label-asc="%s"><span class="rk-ln-sort-btn__icon" aria-hidden="true">↓</span><span class="rk-ln-sort-btn__text">%s</span></button>',
					esc_attr__( 'Inverser l’ordre de tri par date', 'rakkor-lastnews' ),
					esc_attr__( 'Plus récents', 'rakkor-lastnews' ),
					esc_attr__( 'Plus anciens', 'rakkor-lastnews' ),
					esc_html__( 'Plus récents', 'rakkor-lastnews' )
				);
			}

			$out .= '</div>';

			if ( $has_desc ) {
				$out .= '<div class="rk-ln-header__desc">' . self::sanitize_richtext( $c['description'] ) . '</div>';
			}

			$out .= '</div>';
		}

		// Posts Grid (1..5 columns) or clean empty state.
		if ( $query->have_posts() ) {
			$out .= '<div class="rk-ln-grid rk-ln-grid--' . absint( $c['columns'] ) . '" data-rk-ln-grid>';

			while ( $query->have_posts() ) {
				$query->the_post();
				$post_id    = get_the_ID();
				$timestamp  = (int) get_post_time( 'U', true, $post_id );
				$date_iso   = get_the_date( DATE_W3C, $post_id );
				$date_human = get_the_date( '', $post_id );
				$permalink  = get_permalink( $post_id );
				$title      = get_the_title( $post_id );
				$excerpt    = wp_trim_words( get_the_excerpt( $post_id ), 18 );
				$cats       = get_the_category( $post_id );
				$cat_name   = ! empty( $cats ) ? $cats[0]->name : '';

				$out .= '<div class="rk-ln-item" data-timestamp="' . esc_attr( (string) $timestamp ) . '">';

				// Publication date ABOVE the card/bubble.
				$out .= '<div class="rk-ln-item__date">';
				$out .= '<time datetime="' . esc_attr( $date_iso ) . '">' . esc_html( $date_human ) . '</time>';
				$out .= '</div>';

				// Card / Bubble.
				$out .= '<article class="rk-ln-card has-gradient-border">';

				$out .= '<a class="rk-ln-card__media" href="' . esc_url( $permalink ) . '" aria-label="' . esc_attr( $title ) . '">';
				if ( has_post_thumbnail( $post_id ) ) {
					$out .= get_the_post_thumbnail(
						$post_id,
						'medium_large',
						array(
							'class'   => 'rk-ln-card__img',
							'loading' => 'lazy',
						)
					);
				} else {
					$out .= '<div class="rk-ln-card__placeholder" aria-hidden="true"><span>' . esc_html( mb_strtoupper( mb_substr( (string) $title, 0, 2 ) ) ) . '</span></div>';
				}
				if ( '' !== $cat_name ) {
					$out .= '<span class="rk-ln-card__cat">' . esc_html( $cat_name ) . '</span>';
				}
				$out .= '</a>';

				$out .= '<div class="rk-ln-card__body">';
				$out .= '<h3 class="rk-ln-card__title"><a href="' . esc_url( $permalink ) . '">' . esc_html( $title ) . '</a></h3>';
				if ( '' !== trim( $excerpt ) ) {
					$out .= '<p class="rk-ln-card__excerpt">' . esc_html( $excerpt ) . '</p>';
				}
				$out .= '<a class="rk-ln-card__more" href="' . esc_url( $permalink ) . '">' . esc_html__( 'Lire l’article →', 'rakkor-lastnews' ) . '</a>';
				$out .= '</div>';

				$out .= '</article>';
				$out .= '</div>';
			}

			wp_reset_postdata();
			$out .= '</div>';
		} else {
			$out .= '<div class="rk-ln-empty has-gradient-border">';
			$out .= '<p>' . esc_html__( 'Aucun article trouvé dans cette sélection pour le moment.', 'rakkor-lastnews' ) . '</p>';
			$out .= '</div>';
		}

		$out .= '</div>';
		return $out;
	}
}

Rakkor_LastNews_Addon::init();
