import type { CompanionActionDefinitions, CompanionInputFieldDropdown } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getSetAddress, getSetOptions, getTargetSets, PLAYBACK_MODE_CHOICES, type SetTarget } from './sets.js'
import {
	getSelectTileOptions,
	getTargetTiles,
	getTileAddress,
	getTileOptions,
	type SelectTileTarget,
	type TileTarget,
} from './tiles.js'

type NoOptions = { options: Record<string, never> }
type TileOptions = { options: TileTarget }
type SetOptions = { options: SetTarget }

export type ActionsSchema = {
	playTile: TileOptions
	backTile: TileOptions
	muteTile: { options: TileTarget & { mode: 'toggle' | 'mute' | 'unmute' } }
	soloTile: { options: TileTarget & { mode: 'toggle' | 'on' | 'off' } }
	loopTile: { options: TileTarget & { mode: 'toggle' | 'on' | 'off' } }
	fadeOutTile: TileOptions
	tileVolume: {
		options: TileTarget & { mode: 'set' | 'increase' | 'decrease'; volume: number; step: number }
	}
	playPauseAll: NoOptions
	stopAll: NoOptions
	previous: NoOptions
	next: NoOptions
	masterVolume: { options: { volume: number } }
	volumeUp: NoOptions
	volumeDown: NoOptions
	mute: NoOptions
	unmute: NoOptions
	toggleMute: NoOptions
	fadeAll: NoOptions
	toggleAB: NoOptions
	playSelected: NoOptions
	selectTile: { options: SelectTileTarget }
	setPosition: SetOptions
	playSet: SetOptions
	resetSet: SetOptions
	listReset: NoOptions
	playbackMode: { options: SetTarget & { mode: number } }
	setLayout: { options: SetTarget & { layout: number } }
	bringForward: NoOptions
	customCommand: { options: { command: string; value: string } }
}

function getModeOption<On extends string, Off extends string>(
	on: On,
	onLabel: string,
	off: Off,
	offLabel: string,
): CompanionInputFieldDropdown<'mode', 'toggle' | On | Off> {
	return {
		id: 'mode',
		type: 'dropdown',
		label: 'Mode',
		default: 'toggle',
		choices: [
			{ id: 'toggle', label: 'Toggle' },
			{ id: on, label: onLabel },
			{ id: off, label: offLabel },
		],
		disableAutoExpression: true,
	}
}

export function getActions(self: FarragoInstance): CompanionActionDefinitions<ActionsSchema> {
	const tileOptions = getTileOptions(self)

	const sendTileCommand = (target: TileTarget, command: string, value: number) => {
		const address = getTileAddress(target)
		if (address) {
			self.sendCommand(`${address}/${command}`, value)
		} else {
			self.log('warn', 'No tile is chosen in the action')
		}
	}

	/** Set a state of the tile, or toggle it if the value is undefined */
	const setTileState = (target: TileTarget, state: 'mute' | 'solo' | 'loop', value: boolean | undefined) => {
		const tiles = getTargetTiles(self, target)
		const isOn = tiles.length > 0 && tiles.every((tile) => tile[state])
		sendTileCommand(target, state, (value ?? !isOn) ? 1 : 0)
	}

	const setOptions = getSetOptions(self, false)
	const setOptionsWithSelected = getSetOptions(self, true)

	const sendSetCommand = (target: SetTarget, command: string, value: number) => {
		const address = getSetAddress(target)
		if (address) {
			self.sendCommand(`${address}/${command}`, value)
		} else {
			self.log('warn', 'No set is chosen in the action')
		}
	}

	return {
		//Tile Actions
		playTile: {
			name: 'Play / Stop Tile',
			options: tileOptions,
			callback: (action) => {
				sendTileCommand(action.options, 'play', 1)
			},
		},
		backTile: {
			name: 'Back Tile',
			options: tileOptions,
			callback: (action) => {
				sendTileCommand(action.options, 'back', 1)
			},
		},
		muteTile: {
			name: 'Mute / Unmute Tile',
			options: [...tileOptions, getModeOption('mute', 'Mute', 'unmute', 'Unmute')],
			callback: (action) => {
				const { mode } = action.options
				setTileState(action.options, 'mute', mode === 'toggle' ? undefined : mode === 'mute')
			},
		},
		soloTile: {
			name: 'Solo Tile',
			options: [...tileOptions, getModeOption('on', 'On', 'off', 'Off')],
			callback: (action) => {
				const { mode } = action.options
				setTileState(action.options, 'solo', mode === 'toggle' ? undefined : mode === 'on')
			},
		},
		loopTile: {
			name: 'Loop Tile',
			options: [...tileOptions, getModeOption('on', 'On', 'off', 'Off')],
			callback: (action) => {
				const { mode } = action.options
				setTileState(action.options, 'loop', mode === 'toggle' ? undefined : mode === 'on')
			},
		},
		fadeOutTile: {
			name: 'Fade Out Tile',
			description: 'Fade out the tile and then stop it, if it is playing',
			options: tileOptions,
			callback: (action) => {
				const tiles = getTargetTiles(self, action.options)
				if (tiles.length === 0) {
					sendTileCommand(action.options, 'fadeOut', 1)
				}
				// Farrago leaves a stopped tile marked as fading out
				for (const tile of tiles.filter((tile) => tile.play)) {
					self.sendCommand(`${tile.id}/fadeOut`, 1)
				}
			},
		},
		tileVolume: {
			name: 'Tile Volume',
			options: [
				...tileOptions,
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Mode',
					default: 'set',
					choices: [
						{ id: 'set', label: 'Set' },
						{ id: 'increase', label: 'Increase' },
						{ id: 'decrease', label: 'Decrease' },
					],
					disableAutoExpression: true,
				},
				{
					id: 'volume',
					type: 'number',
					label: 'Volume (%)',
					default: 100,
					min: 0,
					max: 100,
					clampValues: true,
					isVisibleExpression: `$(options:mode) == 'set'`,
				},
				{
					id: 'step',
					type: 'number',
					label: 'Change by (%)',
					default: 5,
					min: 0,
					max: 100,
					clampValues: true,
					isVisibleExpression: `$(options:mode) != 'set'`,
				},
			],
			callback: (action) => {
				const { mode, volume, step } = action.options
				const address = getTileAddress(action.options)
				if (!address) {
					self.log('warn', 'No tile is chosen in the action')
					return
				}
				if (mode === 'set') {
					self.setTileVolume(address, volume / 100)
					return
				}

				const tiles = getTargetTiles(self, action.options).filter((tile) => tile.volume !== undefined)
				if (tiles.length === 0) {
					self.log('warn', `Tile Volume: the current volume of ${address} is not known yet`)
				}
				for (const { id, volume: current = 0 } of tiles) {
					self.setTileVolume(id, current + (mode === 'increase' ? step : -step) / 100)
				}
			},
		},
		//Transport Actions
		playPauseAll: {
			name: 'Pause / Unpause All Tiles',
			options: [],
			callback: () => {
				self.sendCommand(`/transport/playPauseAll`, 1)
			},
		},
		stopAll: {
			name: 'Stop All Tiles',
			options: [],
			callback: () => {
				self.sendCommand(`/transport/stopAll`, 1)
			},
		},
		previous: {
			name: 'Previous',
			options: [],
			callback: () => {
				self.sendCommand(`/transport/previous`, 1)
			},
		},
		next: {
			name: 'Next',
			options: [],
			callback: () => {
				self.sendCommand(`/transport/next`, 1)
			},
		},
		//Master Actions
		masterVolume: {
			name: 'Set Master Volume',
			options: [
				{
					id: 'volume',
					type: 'number',
					label: 'Volume (%)',
					default: 100,
					min: 0,
					max: 100,
					clampValues: true,
				},
			],
			callback: (action) => {
				self.sendCommand(`/master/volume`, action.options.volume / 100)
			},
		},
		volumeUp: {
			name: 'Master Volume Up',
			options: [],
			callback: () => {
				self.sendCommand(`/master/volumeUp`, 1)
			},
		},
		volumeDown: {
			name: 'Master Volume Down',
			options: [],
			callback: () => {
				self.sendCommand(`/master/volumeDown`, 1)
			},
		},
		mute: {
			name: 'Master Mute',
			options: [],
			callback: () => {
				self.sendCommand(`/master/mute`, 1)
			},
		},
		unmute: {
			name: 'Master Unmute',
			options: [],
			callback: () => {
				self.sendCommand(`/master/mute`, 0)
			},
		},
		toggleMute: {
			name: 'Master Mute Toggle',
			options: [],
			callback: () => {
				const value = self.status.mute ? 0 : 1
				self.sendCommand(`/master/mute`, value)
			},
		},
		fadeAll: {
			name: 'Fade All',
			options: [],
			callback: () => {
				self.sendCommand(`/master/fadeAll`, 1)
			},
		},
		toggleAB: {
			name: 'Toggle A/B',
			options: [],
			callback: () => {
				const value = self.status.toggleAB === 1 ? 0 : 1
				self.sendCommand(`/master/toggleAB`, value)
			},
		},
		playSelected: {
			name: 'Play Selected',
			options: [],
			callback: () => {
				const selected = self.status.selected
				if (!selected) {
					self.log('warn', 'Play Selected: no tile is selected in Farrago')
					return
				}
				self.sendCommand(`/set/selected/tile/${selected}/play`, 1)
			},
		},
		selectTile: {
			name: 'Select Tile',
			description: 'Add the tile to the selected tiles of its set. This does not change which set is selected',
			options: getSelectTileOptions(self),
			callback: (action) => {
				const { tileBy, selectedSetPosition, ...target } = action.options
				if (tileBy === 'selectedSet') {
					self.sendCommand(`/set/selected/tile/${selectedSetPosition}/select`, 1)
				} else {
					sendTileCommand({ ...target, tileBy }, 'select', 1)
				}
			},
		},
		setPosition: {
			name: 'Select Set',
			options: setOptions,
			callback: (action) => {
				sendSetCommand(action.options, 'select', 1)
			},
		},
		playSet: {
			name: 'Play Set',
			options: setOptions,
			callback: (action) => {
				// Farrago only finds a tile by its cell when the set is given by position
				const position =
					action.options.setBy === 'position' ? action.options.position : getTargetSets(self, action.options).at(0)?.id
				if (position === undefined || position === '') {
					self.log('warn', 'Play Set: the set was not found in Farrago')
					return
				}
				self.sendCommand(`/set/${position}/tile/0/0/play`, 1)
			},
		},
		resetSet: {
			name: 'Reset Set',
			description: 'Stop every tile in the set, and select its first tile',
			options: setOptions,
			callback: (action) => {
				sendSetCommand(action.options, 'reset', 1)
			},
		},
		listReset: {
			name: 'Reset List',
			options: [],
			callback: () => {
				self.sendCommand(`/list/reset`, 1)
			},
		},
		playbackMode: {
			name: 'List Playback Mode',
			description: 'Farrago only allows this for sets which use the list layout',
			options: [
				...setOptionsWithSelected,
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Mode',
					choices: PLAYBACK_MODE_CHOICES,
					default: 0,
				},
			],
			callback: (action) => {
				sendSetCommand(action.options, 'playbackMode', action.options.mode)
			},
		},
		setLayout: {
			name: 'Set Layout',
			options: [
				...setOptionsWithSelected,
				{
					id: 'layout',
					type: 'dropdown',
					label: 'Mode',
					choices: [
						{ id: 0, label: 'Grid' },
						{ id: 1, label: 'List' },
					],
					default: 0,
				},
			],
			callback: (action) => {
				sendSetCommand(action.options, 'layout', action.options.layout)
			},
		},
		//Global Actions
		bringForward: {
			name: 'Bring App Forward',
			options: [],
			callback: () => {
				self.sendCommand(`/global/bringForward`, 1)
			},
		},
		customCommand: {
			name: 'Custom Command',
			options: [
				{
					id: 'command',
					type: 'textinput',
					label: 'Command',
					default: '/set/selected/tile/0/0/play',
					useVariables: true,
				},
				{
					id: 'value',
					type: 'textinput',
					label: 'Value',
					default: '1',
					useVariables: true,
				},
			],
			callback: (action) => {
				const { command, value } = action.options
				self.sendCommand(command, value === '' ? undefined : Number(value) || 0)
			},
		},
	}
}
