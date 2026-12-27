import type { DropdownChoice } from '@companion-module/base'

export interface Tile {
	/** OSC address prefix of the tile, eg `/set/0/tile/0/0` */
	id: string
	label?: string
	play?: boolean
	mute?: boolean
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
	id: number
	label: string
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

export function getTileChoices(tiles: Tile[]): { choices: DropdownChoice<string>[]; default: string } {
	const choices = tiles.flatMap(({ id, label }) => (label ? [{ id, label }] : []))
	return { choices, default: choices.length > 0 ? tiles[0].id : '' }
}

export function getSetChoices(sets: TileSet[]): DropdownChoice<number>[] {
	return sets.filter(({ label }) => label).map(({ id, label }) => ({ id, label }))
}

export function getTileVariablePrefix(tileId: string): string {
	return tileId.replaceAll('/', '_').slice(1)
}
