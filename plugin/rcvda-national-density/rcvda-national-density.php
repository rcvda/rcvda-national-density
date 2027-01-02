<?php
/**
 * Plugin Name:       RCVDA National VCFSE Density
 * Description:       National VCFSE density dashboard — active based-in registered VCFSE organisations per 10,000 people for every English local authority, as a GSS-keyed LAD choropleth and a sortable league table with Tees Valley located against the national picture, via the [rcvda_national_density] shortcode. Read live from the public open-data repo over jsDelivr, with automatic fallback to a bundled copy. Data lives in rcvda/england-vcse-density.
 * Version:           0.2.1
 * Author:            RCVDA
 * License:           MIT
 * Text Domain:       rcvda-national-density
 * Update URI:        https://github.com/rcvda/rcvda-national-density
 * Primary Branch:    main
 * Release Asset:     true
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'RCVDA_NATIONAL_DENSITY_VER', '0.2.1' );
define( 'RCVDA_NATIONAL_DENSITY_URL', plugin_dir_url( __FILE__ ) );
define( 'RCVDA_NATIONAL_DENSITY_DIR', plugin_dir_path( __FILE__ ) );

function rcvda_national_density_default_ref() {
	return apply_filters( 'rcvda_national_density_ref', 'main' );
}

function rcvda_national_density_cdn_url( $repo, $path, $ref = '' ) {
	$ref = $ref ? $ref : rcvda_national_density_default_ref();
	return sprintf( 'https://cdn.jsdelivr.net/gh/%s@%s/%s', $repo, rawurlencode( $ref ), ltrim( $path, '/' ) );
}

function rcvda_national_density_register_assets() {
	wp_register_style(
		'rcvda-national-density',
		RCVDA_NATIONAL_DENSITY_URL . 'assets/css/national-density.css',
		array(),
		RCVDA_NATIONAL_DENSITY_VER
	);
	wp_register_script(
		'rcvda-national-density',
		RCVDA_NATIONAL_DENSITY_URL . 'assets/js/national-density.js',
		array(),
		RCVDA_NATIONAL_DENSITY_VER,
		true
	);
}
add_action( 'init', 'rcvda_national_density_register_assets' );

/**
 * [rcvda_national_density source="live" ref="" title="" area=""]
 *
 * source — "live" (default): load from jsDelivr, falling back to the bundled copies. "bundled": bundled only.
 * ref    — git branch or release tag for live data (default filterable "main").
 * title  — masthead heading (default "National VCFSE Density"; "none" suppresses it).
 * area   — optional GSS code to spotlight on load (default the five Tees Valley boroughs).
 */
function rcvda_national_density_shortcode( $atts ) {
	$atts = shortcode_atts(
		array(
			'source' => 'live',
			'ref'    => '',
			'title'  => '',
			'area'   => '',
		),
		$atts,
		'rcvda_national_density'
	);

	wp_enqueue_style( 'rcvda-national-density' );
	wp_enqueue_script( 'rcvda-national-density' );

	$repo   = 'rcvda/england-vcse-density';
	$source = ( 'bundled' === strtolower( $atts['source'] ) ) ? 'bundled' : 'live';

	$bundled_data = RCVDA_NATIONAL_DENSITY_URL . 'assets/data/national-vcse-density.json';
	$bundled_series = RCVDA_NATIONAL_DENSITY_URL . 'assets/data/national-vcse-density-series.json';
	$bundled_geo  = RCVDA_NATIONAL_DENSITY_URL . 'assets/data/geo/england-lad-2026-buc.geojson';

	if ( 'live' === $source ) {
		$dsrc = rcvda_national_density_cdn_url( $repo, 'data/national-vcse-density.json', $atts['ref'] );
		$gsrc = rcvda_national_density_cdn_url( $repo, 'data/geo/england-lad-2026-buc.geojson', $atts['ref'] );
		$ssrc = rcvda_national_density_cdn_url( $repo, 'data/national-vcse-density-series.json', $atts['ref'] );
	} else {
		$dsrc = $bundled_data;
		$gsrc = $bundled_geo;
		$ssrc = $bundled_series;
	}

	$title = $atts['title'];
	if ( 'none' === strtolower( trim( $title ) ) ) {
		$title = '';
	} elseif ( '' === $title ) {
		$title = 'National VCFSE Density';
	}

	static $n = 0;
	$n++;
	$id = 'rcvda-national-density-' . $n;

	return sprintf(
		'<div class="rcvda-national-density" id="%s" data-src="%s" data-fallback="%s" data-series="%s" data-series-fallback="%s" data-geo="%s" data-geo-fallback="%s" data-title="%s" data-area="%s"></div>',
		esc_attr( $id ),
		esc_url( $dsrc ),
		esc_url( $bundled_data ),
		esc_url( $ssrc ),
		esc_url( $bundled_series ),
		esc_url( $gsrc ),
		esc_url( $bundled_geo ),
		esc_attr( $title ),
		esc_attr( strtoupper( trim( $atts['area'] ) ) )
	);
}
add_shortcode( 'rcvda_national_density', 'rcvda_national_density_shortcode' );
