/**
 * Farrago reports every tile separately by its position and uuid, without saying which belong together.
 * Each report is complete, so they are tracked as separate tiles. It also reports them by name, but that is
 * ignored as tiles sharing a name are mixed together.
 */
export type TileKind = 'position' | 'uuid'

export interface Tile {
	/** OSC address prefix of the tile, eg `/set/0/tile/0/0` or `/tile/<uuid>` */
	id: string
	kind: TileKind
	/** Position of the set containing the tile */
	setId?: number
	label?: string
	play?: boolean
	mute?: boolean
	solo?: boolean
	loop?: boolean
	/** Whether the tile is fading out, after which it stops */
	fadeOut?: boolean
	/** 1 is 100%, but Farrago allows more */
	volume?: number
	color?: number
	icon?: string
	duration?: number
	remainingTime?: number
	/** Consecutive status refreshes this was missing from */
	missed: number
}

export interface TileSet {
	/** Position in the list of sets */
	id: number
	uuid?: string
	label?: string
	playbackMode?: number
	/** Consecutive status refreshes this was missing from */
	missed: number
}

export interface FarragoStatus {
	/** Position of the selected tile, eg `0/0` */
	selected?: string
	selectedSet?: number
	mute?: boolean
	toggleAB?: number
	volume?: number
}

export function getTileVariablePrefix(tileId: string): string {
	return tileId.replaceAll('/', '_').slice(1)
}

/** Farrago replaces the spaces of names in addresses */
export function toAddressName(name: string): string {
	return name.trim().replaceAll(' ', '_')
}
