import {
	combineRgb,
	type CompanionPresetDefinitions,
	type CompanionPresetGroup,
	type CompanionPresetSection,
	type SomePresetActionEntry,
	type SomePresetSimpleFeedbackEntry,
} from '@companion-module/base'
import type FarragoInstance from './main.js'
import type { ModuleSchema } from './main.js'
import { getSetTarget } from './sets.js'
import { getTileVariablePrefix } from './state.js'
import { getSetName, getTilesByPosition, getTilesByUuid, getTileTarget } from './tiles.js'

const ColorWhite = combineRgb(255, 255, 255)
const ColorBlack = combineRgb(0, 0, 0)
const ColorRed = combineRgb(200, 0, 0)
const ColorGreen = combineRgb(0, 200, 0)

export function getPresets(self: FarragoInstance): {
	structure: CompanionPresetSection<ModuleSchema>[]
	presets: CompanionPresetDefinitions<ModuleSchema>
} {
	const presets: CompanionPresetDefinitions<ModuleSchema> = {
		//Transport Controls
		previous: {
			type: 'simple',
			name: 'Previous',
			style: {
				text: '⏪\\nPrevious',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'previous',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		next: {
			type: 'simple',
			name: 'Next',
			style: {
				text: '⏩\\nNext',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'next',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		playPauseAll: {
			type: 'simple',
			name: 'Pause All',
			style: {
				text: '⏯️\\nPlay/Pause\\nAll',
				size: 12,
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'playPauseAll',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		playSelected: {
			type: 'simple',
			name: 'Play Selected',
			style: {
				text: '▶️\\nPlay',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'playSelected',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [
				{
					feedbackId: 'playing',
					options: {},
					style: {
						bgcolor: ColorGreen,
					},
				},
			],
		},
		stopAll: {
			type: 'simple',
			name: 'Stop All',
			style: {
				text: '⏹️\\nStop\\nAll',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'stopAll',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		fadeAll: {
			type: 'simple',
			name: 'Fade All',
			style: {
				text: '📐\\nFade\\nAll',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'fadeAll',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		//Master Controls
		volumeDown: {
			type: 'simple',
			name: 'Volume Down',
			style: {
				text: '🔽\\nVolume',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'volumeDown',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		volumeUp: {
			type: 'simple',
			name: 'Volume Up',
			style: {
				text: '🔼\\nVolume',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'volumeUp',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		toggleAB: {
			type: 'simple',
			name: 'Toggle A/B',
			style: {
				text: '🅰️🅱️\\nToggle A/B',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'toggleAB',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
		toggleABFeedback: {
			type: 'simple',
			name: 'Toggle A/B Feedback',
			style: {
				text: '🅰️\\nSet to A',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'toggleAB',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [
				{
					feedbackId: 'volumeAB',
					options: {
						char: 0,
					},
					style: {
						text: '🅱️\\nSet to B',
					},
				},
				{
					feedbackId: 'volumeAB',
					options: { char: 1 },
					style: {
						text: '🅰️\\nSet to A',
					},
				},
			],
		},
		mute: {
			type: 'simple',
			name: 'Mute',
			style: {
				text: '🔇\\nMute',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'mute',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [
				{
					feedbackId: 'mute',
					options: {},
					style: {
						bgcolor: ColorRed,
					},
				},
			],
		},
		unmute: {
			type: 'simple',
			name: 'Unmute',
			style: {
				text: '🔈\\nUnmute',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'unmute',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [
				{
					feedbackId: 'mute',
					options: {},
					style: {
						bgcolor: ColorGreen,
					},
					isInverted: true,
				},
			],
		},
		toggleMute: {
			type: 'simple',
			name: 'Toggle Mute',
			style: {
				text: 'Toggle Mute',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'toggleMute',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [
				{
					feedbackId: 'mute',
					options: {},
					style: {
						bgcolor: ColorRed,
						text: '🔇\\nMuted',
					},
				},
				{
					feedbackId: 'mute',
					options: {},
					style: {
						bgcolor: ColorGreen,
						text: '🔈\\nUnmuted',
					},
					isInverted: true,
				},
			],
		},
		masterVolume: {
			type: 'simple',
			name: 'Master Volume',
			style: {
				text: 'Volume:\\n$(farrago:volume)',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [],
					up: [],
				},
			],
			feedbacks: [],
		},
		setMasterVolume: {
			type: 'simple',
			name: 'Set Master Volume',
			style: {
				text: 'Volume\\n$(local:volume)%',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'masterVolume',
							options: { volume: { isExpression: true, value: '$(local:volume)' } },
						},
					],
					up: [],
				},
			],
			feedbacks: [],
			localVariables: [{ variableType: 'simple', variableName: 'volume', startupValue: 100 }],
		},
		bringForward: {
			type: 'simple',
			name: 'Bring App Forward',
			style: {
				text: 'Bring App Forward',
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'bringForward',
							options: {},
						},
					],
					up: [],
				},
			],
			feedbacks: [],
		},
	}

	const structure: CompanionPresetSection<ModuleSchema>[] = [
		{
			id: 'transport',
			name: 'Transport Controls',
			definitions: ['previous', 'next', 'playPauseAll', 'playSelected', 'stopAll', 'fadeAll'],
		},
		{
			id: 'master',
			name: 'Master Controls',
			definitions: [
				'volumeDown',
				'volumeUp',
				'toggleAB',
				'toggleABFeedback',
				'mute',
				'unmute',
				'toggleMute',
				'masterVolume',
				'bringForward',
			],
		},
		{
			id: 'master_volume',
			name: 'Set Master Volume',
			definitions: [
				{
					id: 'master_volume',
					type: 'template',
					name: 'Set Master Volume',
					presetId: 'setMasterVolume',
					templateVariableName: 'volume',
					templateValues: [0, 25, 50, 75, 100].map((value) => ({ name: `Set Master Volume to ${value}%`, value })),
				},
			],
		},
	]

	//Tile Presets
	const tileSections = new Map<string, string[]>()
	const tilesByUuid = getTilesByUuid(self)
	// Fall back to positions, in case a version of Farrago does not report uuids
	const presetTiles = tilesByUuid.length > 0 ? tilesByUuid : getTilesByPosition(self)
	presetTiles.forEach((tile) => {
		const id = tile.id
		const variableName = getTileVariablePrefix(id)
		const setName = getSetName(self, tile)

		tileSections.set(setName, [...(tileSections.get(setName) ?? []), id])

		presets[id] = {
			type: 'simple',
			name: tile.label ?? id,
			style: {
				text: `$(farrago:${variableName}_icon)\\n$(farrago:${variableName}_name)`,
				size: '14',
				color: ColorWhite,
				bgcolor: ColorBlack,
			},
			steps: [
				{
					down: [
						{
							actionId: 'playTile',
							options: getTileTarget(tile),
						},
					],
					up: [],
				},
			],
			feedbacks: [
				{
					feedbackId: 'tileColor',
					options: getTileTarget(tile),
				},
				{
					feedbackId: 'tilePlaying',
					options: getTileTarget(tile),
					style: {
						bgcolor: ColorRed,
					},
				},
			],
		}
	})
	for (const [setName, definitions] of tileSections) {
		structure.push({ id: `tiles_${setName}`, name: `Tiles - ${setName}`, definitions })
	}

	//Tile Control Presets, which are templates as each control has a button for every tile
	if (tilesByUuid.length > 0) {
		const tileOptions = {
			tileBy: 'tile' as const,
			tile: { isExpression: true as const, value: '$(local:tile)' },
			position: '',
			name: '',
		}
		const tileControls: {
			id: string
			name: string
			text: string
			action: SomePresetActionEntry<ModuleSchema>
			feedback: SomePresetSimpleFeedbackEntry<ModuleSchema>
		}[] = [
			{
				id: 'soloTile',
				name: 'Solo',
				text: 'Solo',
				action: { actionId: 'soloTile', options: { ...tileOptions, mode: 'toggle' } },
				feedback: { feedbackId: 'tileSolo', options: tileOptions, style: { bgcolor: ColorGreen } },
			},
			{
				id: 'loopTile',
				name: 'Loop',
				text: '🔁 Loop',
				action: { actionId: 'loopTile', options: { ...tileOptions, mode: 'toggle' } },
				feedback: { feedbackId: 'tileLoop', options: tileOptions, style: { bgcolor: ColorGreen } },
			},
			{
				id: 'fadeOutTile',
				name: 'Fade Out',
				text: 'Fade Out',
				action: { actionId: 'fadeOutTile', options: tileOptions },
				feedback: { feedbackId: 'tileFading', options: tileOptions, style: { bgcolor: ColorRed } },
			},
		]

		const tilesBySet = Map.groupBy(tilesByUuid, (tile) => getSetName(self, tile))
		for (const { id, name, text, action, feedback } of tileControls) {
			presets[id] = {
				type: 'simple',
				name: `${name} Tile`,
				style: {
					text: `${text}\\n$(farrago:tile_$(local:tile)_name)`,
					size: '14',
					color: ColorWhite,
					bgcolor: ColorBlack,
				},
				steps: [{ down: [action], up: [] }],
				feedbacks: [feedback],
				localVariables: [{ variableType: 'simple', variableName: 'tile', startupValue: '' }],
			}
			structure.push({
				id: `tile_${id}`,
				name: `${name} Tiles`,
				definitions: [...tilesBySet].map(([setName, tiles]): CompanionPresetGroup<ModuleSchema> => ({
					id: `${id}_${setName}`,
					type: 'template',
					name: setName,
					presetId: id,
					templateVariableName: 'tile',
					templateValues: tiles.map((tile) => ({ name: `${name} ${tile.label}`, value: getTileTarget(tile).tile })),
				})),
			})
		}
	}

	//Set Presets
	const setPresetIds: string[] = []
	self.sets.forEach((set) => {
		if (set.label) {
			const presetId = `set_${set.uuid ?? set.id}`
			setPresetIds.push(presetId)

			presets[presetId] = {
				type: 'simple',
				name: set.label,
				style: {
					text: `$(farrago:${presetId}_name)`,
					size: '14',
					color: ColorWhite,
					bgcolor: ColorBlack,
				},
				steps: [
					{
						down: [
							{
								actionId: 'setPosition',
								options: getSetTarget(set),
							},
						],
						up: [],
					},
				],
				feedbacks: [
					{
						feedbackId: 'setSelected',
						options: getSetTarget(set),
						style: {
							bgcolor: ColorGreen,
						},
					},
				],
			}
		}
	})
	if (setPresetIds.length > 0) {
		structure.push({ id: 'sets', name: 'Set Buttons', definitions: setPresetIds })
	}

	return { structure, presets }
}
