import { combineRgb, type CompanionFeedbackDefinitions } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getSetOptions, getTargetSets, PLAYBACK_MODE_CHOICES, type SetTarget } from './sets.js'
import { getTargetTiles, getTileOptions, type TileTarget } from './tiles.js'

type NoOptions = Record<string, never>

export type FeedbacksSchema = {
	tilePlaying: { type: 'boolean'; options: TileTarget }
	tileMuted: { type: 'boolean'; options: TileTarget }
	tileSolo: { type: 'boolean'; options: TileTarget }
	tileLoop: { type: 'boolean'; options: TileTarget }
	tileFading: { type: 'boolean'; options: TileTarget }
	tileColor: { type: 'advanced'; options: TileTarget }
	playing: { type: 'boolean'; options: NoOptions }
	setSelected: { type: 'boolean'; options: SetTarget }
	playbackMode: { type: 'boolean'; options: SetTarget & { mode: number } }
	mute: { type: 'boolean'; options: NoOptions }
	volumeAB: { type: 'boolean'; options: { char: number } }
}

const ColorWhite = combineRgb(255, 255, 255)
const ColorBlack = combineRgb(0, 0, 0)
const ColorRed = combineRgb(200, 0, 0)
const ColorGreen = combineRgb(0, 200, 0)

const FarragoColors: Record<number, number> = {
	0: combineRgb(169, 78, 255),
	0.125: combineRgb(252, 41, 231),
	0.25: combineRgb(252, 58, 41),
	0.375: combineRgb(252, 90, 9),
	0.5: combineRgb(253, 170, 9),
	0.625: combineRgb(57, 208, 28),
	0.75: combineRgb(23, 178, 186),
	0.875: combineRgb(52, 123, 254),
	1: combineRgb(255, 255, 255),
}

export function getFeedbacks(self: FarragoInstance): CompanionFeedbackDefinitions<FeedbacksSchema> {
	const tileOptions = getTileOptions(self)

	return {
		tilePlaying: {
			type: 'boolean',
			name: 'Tile Playing',
			description: 'Change style if the selected tile is playing',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: tileOptions,
			callback: (feedback) => {
				return getTargetTiles(self, feedback.options).some((tile) => tile.play)
			},
		},
		tileMuted: {
			type: 'boolean',
			name: 'Tile Muted',
			description: 'Change style if the selected tile is muted',
			defaultStyle: {
				bgcolor: ColorRed,
			},
			options: tileOptions,
			callback: (feedback) => {
				return getTargetTiles(self, feedback.options).some((tile) => tile.mute)
			},
		},
		tileSolo: {
			type: 'boolean',
			name: 'Tile Solo',
			description: 'Change style if the selected tile is soloed',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: tileOptions,
			callback: (feedback) => {
				return getTargetTiles(self, feedback.options).some((tile) => tile.solo)
			},
		},
		tileLoop: {
			type: 'boolean',
			name: 'Tile Loop',
			description: 'Change style if the selected tile is set to loop',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: tileOptions,
			callback: (feedback) => {
				return getTargetTiles(self, feedback.options).some((tile) => tile.loop)
			},
		},
		tileFading: {
			type: 'boolean',
			name: 'Tile Fading Out',
			description: 'Change style if the selected tile is fading out',
			defaultStyle: {
				bgcolor: ColorRed,
			},
			options: tileOptions,
			callback: (feedback) => {
				return getTargetTiles(self, feedback.options).some((tile) => tile.fadeOut)
			},
		},
		tileColor: {
			type: 'advanced',
			name: 'Tile Color',
			description: 'Change the background color to match the tile color',
			options: tileOptions,
			affectedProperties: ['bgcolor', 'color'],
			callback: (feedback) => {
				const tile = getTargetTiles(self, feedback.options).at(0)
				if (!tile) return {}

				return {
					bgcolor: (tile.color !== undefined && FarragoColors[tile.color]) || ColorBlack,
					color: tile.color === 1 ? ColorBlack : ColorWhite,
				}
			},
		},
		playing: {
			type: 'boolean',
			name: 'Playing',
			description: 'Change style if any tile is playing',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: [],
			callback: () => {
				return [...self.tiles.values()].some(({ play }) => play === true)
			},
		},
		setSelected: {
			type: 'boolean',
			name: 'Set Selected',
			description: 'Change style if a set is selected',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: getSetOptions(self, false),
			callback: (feedback) => {
				return getTargetSets(self, feedback.options).some((set) => set.id === self.status.selectedSet)
			},
		},
		playbackMode: {
			type: 'boolean',
			name: 'List Playback Mode',
			description: 'Change style if a set uses a playback mode',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: [
				...getSetOptions(self, true),
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Mode',
					choices: PLAYBACK_MODE_CHOICES,
					default: 0,
				},
			],
			callback: (feedback) => {
				return getTargetSets(self, feedback.options).some((set) => set.playbackMode === feedback.options.mode)
			},
		},
		mute: {
			type: 'boolean',
			name: 'Master Mute',
			description: 'Change style if the master volume is muted',
			defaultStyle: {
				bgcolor: ColorRed,
			},
			options: [],
			callback: () => {
				return !!self.status.mute
			},
		},
		volumeAB: {
			type: 'boolean',
			name: 'Volume A/B Status',
			description: 'Change style if the master volume is set to A or B',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: [
				{
					id: 'char',
					type: 'dropdown',
					label: 'A / B',
					default: 0,
					choices: [
						{ id: 0, label: 'A' },
						{ id: 1, label: 'B' },
					],
				},
			],
			callback: (feedback) => {
				return feedback.options.char === self.status.toggleAB
			},
		},
	}
}
