import { combineRgb, type CompanionFeedbackDefinitions, type CompanionInputFieldDropdown } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getSetChoices, getTileChoices } from './state.js'

type NoOptions = Record<string, never>

export type FeedbacksSchema = {
	tilePlaying: { type: 'boolean'; options: { tile: string } }
	tileColor: { type: 'advanced'; options: { tile: string } }
	playing: { type: 'boolean'; options: NoOptions }
	setSelected: { type: 'boolean'; options: { set: number | string } }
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

	return {
		tilePlaying: {
			type: 'boolean',
			name: 'Title Playing',
			description: 'Change style if the selected tile is playing',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: [tileOption],
			callback: (feedback) => {
				return !!self.tiles.find((tile) => tile.id === feedback.options.tile)?.play
			},
		},
		tileColor: {
			type: 'advanced',
			name: 'Title Color',
			description: 'Change the background color to match the tile color',
			options: [tileOption],
			affectedProperties: ['bgcolor', 'color'],
			callback: (feedback) => {
				const tile = self.tiles.find((tile) => tile.id === feedback.options.tile)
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
				return self.tiles.some(({ play }) => play === true)
			},
		},
		setSelected: {
			type: 'boolean',
			name: 'Set Selected',
			description: 'Change style if a set is selected',
			defaultStyle: {
				bgcolor: ColorGreen,
			},
			options: [
				{
					id: 'set',
					type: 'dropdown',
					label: 'Set',
					default: 0,
					choices: getSetChoices(self.sets),
					allowInvalidValues: true,
				},
			],
			callback: (feedback) => {
				// Values which aren't in the choices arrive as strings
				return Number(feedback.options.set) === self.status.selectedSet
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
