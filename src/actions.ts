import type { CompanionActionDefinitions } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getSetAddress, getSetOptions, type SetTarget } from './sets.js'
import { getTargetTiles, getTileAddress, getTileOptions, type TileTarget } from './tiles.js'

type NoOptions = { options: Record<string, never> }
type TileOptions = { options: TileTarget }
type SetOptions = { options: SetTarget }

export type ActionsSchema = {
	playTile: TileOptions
	backTile: TileOptions
	muteTile: { options: TileTarget & { mode: 'toggle' | 'mute' | 'unmute' } }
	tileVolume: {
		options: TileTarget & { mode: 'set' | 'increase' | 'decrease'; volume: number; step: number }
	}
	playPauseAll: NoOptions
	stopAll: NoOptions
	previous: NoOptions
	next: NoOptions
	volumeUp: NoOptions
	volumeDown: NoOptions
	mute: NoOptions
	unmute: NoOptions
	toggleMute: NoOptions
	fadeAll: NoOptions
	toggleAB: NoOptions
	playSelected: NoOptions
	selectTile: { options: { tile: string } }
	setPosition: SetOptions
	playSet: SetOptions
	listReset: NoOptions
	playbackMode: { options: { mode: number } }
	setLayout: { options: { layout: number } }
	bringForward: NoOptions
	customCommand: { options: { command: string; value: string } }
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

	const setOptions = getSetOptions(self)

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
			options: [
				...tileOptions,
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Mode',
					default: 'toggle',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'mute', label: 'Mute' },
						{ id: 'unmute', label: 'Unmute' },
					],
					disableAutoExpression: true,
				},
			],
			callback: (action) => {
				const { mode } = action.options
				const tiles = getTargetTiles(self, action.options)
				const isMuted = tiles.length > 0 && tiles.every((tile) => tile.mute)
				const mute = mode === 'toggle' ? !isMuted : mode === 'mute'
				sendTileCommand(action.options, 'mute', mute ? 1 : 0)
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
			name: 'Select Tile in Current Set',
			options: [
				{
					id: 'tile',
					type: 'textinput',
					label: 'Tile Position',
					default: '0/0',
				},
			],
			callback: (action) => {
				const tile = action.options.tile
				self.sendCommand(`/set/selected/tile/${tile}/select`, 1)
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
				sendSetCommand(action.options, 'tile/0/0/play', 1)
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
			options: [
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Mode',
					choices: [
						{ id: 0, label: 'Queued' },
						{ id: 1, label: 'Continuous' },
					],
					default: 0,
				},
			],
			callback: (action) => {
				const mode = action.options.mode
				self.sendCommand(`/set/selected/playbackMode`, mode)
			},
		},
		setLayout: {
			name: 'Set Layout',
			options: [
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
				const layout = action.options.layout
				self.sendCommand(`/set/selected/layout`, layout)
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
