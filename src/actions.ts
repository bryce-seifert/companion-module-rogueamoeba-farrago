import type { CompanionActionDefinitions, CompanionInputFieldDropdown } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getSetChoices, getTileChoices } from './state.js'

type NoOptions = { options: Record<string, never> }
type TileOptions = { options: { tile: string } }
type SetOptions = { options: { set: number | string } }

export type ActionsSchema = {
	playTile: TileOptions
	backTile: TileOptions
	muteTile: { options: { tile: string; mode: 'toggle' | 'mute' | 'unmute' } }
	tileVolume: {
		options: { tile: string; mode: 'set' | 'increase' | 'decrease'; volume: number; step: number }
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
	selectTile: TileOptions
	setPosition: SetOptions
	playSet: SetOptions
	listReset: NoOptions
	playbackMode: { options: { mode: number } }
	setLayout: { options: { layout: number } }
	bringForward: NoOptions
	customCommand: { options: { command: string; value: string } }
}

export function getActions(self: FarragoInstance): CompanionActionDefinitions<ActionsSchema> {
	const tileChoices = getTileChoices(self.tiles)

	// Tiles and sets are discovered at runtime, so saved values must still work before Farrago has reported them
	const tileOption: CompanionInputFieldDropdown<'tile', string> = {
		id: 'tile',
		type: 'dropdown',
		label: 'Tile',
		default: tileChoices.default,
		choices: tileChoices.choices,
		allowInvalidValues: true,
	}
	const setOption: CompanionInputFieldDropdown<'set', number> = {
		id: 'set',
		type: 'dropdown',
		label: 'Set',
		choices: getSetChoices(self.sets),
		default: 0,
		allowInvalidValues: true,
	}

	return {
		//Tile Actions
		playTile: {
			name: 'Play / Stop Tile',
			options: [tileOption],
			callback: (action) => {
				self.sendCommand(`${action.options.tile}/play`, 1)
			},
		},
		backTile: {
			name: 'Back Tile',
			options: [tileOption],
			callback: (action) => {
				self.sendCommand(`${action.options.tile}/back`, 1)
			},
		},
		muteTile: {
			name: 'Mute / Unmute Tile',
			options: [
				tileOption,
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
				const { tile: tileId, mode } = action.options
				const isMuted = self.tiles.find((tile) => tile.id === tileId)?.mute
				const mute = mode === 'toggle' ? !isMuted : mode === 'mute'
				self.sendCommand(`${tileId}/mute`, mute ? 1 : 0)
			},
		},
		tileVolume: {
			name: 'Tile Volume',
			options: [
				tileOption,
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
				const { tile: tileId, mode, volume, step } = action.options
				if (mode === 'set') {
					self.setTileVolume(tileId, volume / 100)
					return
				}

				const current = self.tiles.find((tile) => tile.id === tileId)?.volume
				if (current === undefined) {
					self.log('warn', `Tile Volume: the current volume of ${tileId} is not known yet`)
					return
				}
				self.setTileVolume(tileId, current + (mode === 'increase' ? step : -step) / 100)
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
			options: [setOption],
			callback: (action) => {
				const set = action.options.set
				self.sendCommand(`/set/${set}/select`, 1)
			},
		},
		playSet: {
			name: 'Play Set',
			options: [setOption],
			callback: (action) => {
				const set = action.options.set
				self.sendCommand(`/set/${set}/tile/0/0/play`, 1)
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
