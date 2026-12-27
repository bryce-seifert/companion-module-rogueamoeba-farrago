import type { CompanionInputFieldDropdown, CompanionInputFieldTextInput } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { toAddressName, type Tile } from './state.js'

export type TileTarget = {
	tileBy: 'tile' | 'position' | 'name'
	/** Uuid of the tile */
	tile: string
	/** OSC address of the position, eg `/set/0/tile/0/0` */
	position: string
	name: string
}

export type SelectTileTarget = Omit<TileTarget, 'tileBy'> & {
	tileBy: TileTarget['tileBy'] | 'selectedSet'
	/** Position in the selected set, eg `0/0` */
	selectedSetPosition: string
}

const UUID_ADDRESS_PREFIX = '/tile/'

/** Get the OSC address of the tile chosen in the options, or undefined if none is */
export function getTileAddress(target: TileTarget): string | undefined {
	switch (target.tileBy) {
		case 'tile':
			return target.tile ? `${UUID_ADDRESS_PREFIX}${target.tile.toUpperCase()}` : undefined
		case 'position':
			return target.position || undefined
		case 'name':
			return target.name ? `/tile/${toAddressName(target.name)}` : undefined
	}
}

/** Get the known tiles which the options control. A name controls every tile which has it */
export function getTargetTiles(self: FarragoInstance, target: TileTarget): Tile[] {
	const address = getTileAddress(target)
	if (!address) return []

	if (target.tileBy === 'name') {
		return [...self.tiles.values()].filter(
			(tile) => tile.kind === 'uuid' && tile.label && `/tile/${toAddressName(tile.label)}` === address,
		)
	}

	const tile = self.tiles.get(address)
	return tile ? [tile] : []
}

/** Get the options which target a tile found with getTilesByPosition or getTilesByUuid */
export function getTileTarget(tile: Tile): TileTarget {
	return tile.kind === 'position'
		? { tileBy: 'position', tile: '', position: tile.id, name: '' }
		: { tileBy: 'tile', tile: getUuid(tile), position: '', name: '' }
}

function getUuid(tile: Tile): string {
	return tile.id.slice(UUID_ADDRESS_PREFIX.length)
}

export function getSetName(self: FarragoInstance, tile: Tile): string {
	return self.sets.find((set) => set.id === tile.setId)?.label ?? 'Unknown Set'
}

/** Named tiles by set, then x position, then y position */
export function getTilesByPosition(self: FarragoInstance): Tile[] {
	return [...self.tiles.values()]
		.filter((tile) => tile.kind === 'position' && tile.label)
		.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
}

/** Named tiles by uuid, in the same order as their positions where the name makes that clear */
export function getTilesByUuid(self: FarragoInstance): Tile[] {
	const getKey = (tile: Tile) => `${tile.setId}/${tile.label}`
	const order = new Map(getTilesByPosition(self).map((tile, index) => [getKey(tile), index]))
	const getOrder = (tile: Tile) => order.get(getKey(tile)) ?? order.size

	return [...self.tiles.values()]
		.filter((tile) => tile.kind === 'uuid' && tile.label)
		.sort((a, b) => getOrder(a) - getOrder(b) || a.id.localeCompare(b.id))
}

export function getTileOptions(
	self: FarragoInstance,
): (CompanionInputFieldDropdown<keyof TileTarget, string> | CompanionInputFieldTextInput<keyof TileTarget>)[] {
	const tiles = getTilesByUuid(self).map((tile) => ({
		id: getUuid(tile),
		label: `${tile.label} (${getSetName(self, tile)})`,
	}))
	const positions = getTilesByPosition(self).map((tile) => {
		const [x, y] = tile.id.split('/').slice(-2)
		return { id: tile.id, label: `${getSetName(self, tile)} ${x}/${y}: ${tile.label}` }
	})

	return [
		{
			id: 'tileBy',
			type: 'dropdown',
			label: 'Find tile by',
			default: 'tile',
			choices: [
				{ id: 'tile', label: 'Tile' },
				{ id: 'position', label: 'Position' },
				{ id: 'name', label: 'Name' },
			],
			description:
				'Tile follows the tile when it is moved or renamed. Position uses whichever tile is there at the time',
			disableAutoExpression: true,
		},
		// Tiles are discovered at runtime, so saved values must still work before Farrago has reported them
		{
			id: 'tile',
			type: 'dropdown',
			label: 'Tile',
			default: tiles[0]?.id ?? '',
			choices: tiles,
			allowInvalidValues: true,
			expressionDescription: 'The UUID of the tile',
			isVisibleExpression: `$(options:tileBy) == 'tile'`,
		},
		{
			id: 'position',
			type: 'dropdown',
			label: 'Position',
			default: positions[0]?.id ?? '',
			choices: positions,
			allowInvalidValues: true,
			expressionDescription: 'For example /set/0/tile/0/0, for the top left tile of the first set',
			isVisibleExpression: `$(options:tileBy) == 'position'`,
		},
		{
			id: 'name',
			type: 'textinput',
			label: 'Name',
			default: '',
			useVariables: true,
			description: 'The name of the tile in Farrago. If several tiles have this name, it controls all of them',
			isVisibleExpression: `$(options:tileBy) == 'name'`,
		},
	]
}

export function getSelectTileOptions(
	self: FarragoInstance,
): (
	CompanionInputFieldDropdown<keyof SelectTileTarget, string> | CompanionInputFieldTextInput<keyof SelectTileTarget>
)[] {
	return [
		...getTileOptions(self).map((option) =>
			option.type === 'dropdown' && option.id === 'tileBy'
				? { ...option, choices: [...option.choices, { id: 'selectedSet', label: 'Position in selected set' }] }
				: option,
		),
		{
			id: 'selectedSetPosition',
			type: 'textinput',
			label: 'Position in selected set',
			default: '0/0',
			useVariables: true,
			description: 'The column and row of the tile, where 0/0 is the top left',
			isVisibleExpression: `$(options:tileBy) == 'selectedSet'`,
		},
	]
}
