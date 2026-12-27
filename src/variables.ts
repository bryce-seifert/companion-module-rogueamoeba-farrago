import type { CompanionVariableDefinitions } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getTileVariablePrefix } from './state.js'

// Tile and set variables depend on what is loaded in Farrago
export type VariablesSchema = {
	[variableId: string]: string | undefined
}

export function getVariables(self: FarragoInstance): {
	definitions: CompanionVariableDefinitions<VariablesSchema>
	values: VariablesSchema
} {
	const definitions: CompanionVariableDefinitions<VariablesSchema> = {}
	const values: VariablesSchema = {}

	//Tile Variables
	self.tiles.forEach((tile) => {
		if (tile.label) {
			const variableName = getTileVariablePrefix(tile.id)
			definitions[`${variableName}_name`] = { name: `Tile ${variableName} - Name` }
			definitions[`${variableName}_icon`] = { name: `Tile ${variableName} - Icon` }
			definitions[`${variableName}_volume`] = { name: `Tile ${variableName} - Volume` }
			definitions[`${variableName}_duration`] = { name: `Tile ${variableName} - Duration` }
			definitions[`${variableName}_remainingTime`] = { name: `Tile ${variableName} - Remaining Time` }

			values[`${variableName}_name`] = tile.label
			values[`${variableName}_icon`] = tile.icon
			values[`${variableName}_volume`] = self.volumeToPercent(tile.volume)
			values[`${variableName}_duration`] = self.secondsToMS(tile.duration)
			values[`${variableName}_remainingTime`] = self.secondsToMS(tile.remainingTime)
		}
	})

	//Set Variables
	self.sets.forEach((set) => {
		if (set.label) {
			const variableId = `set_${set.id}_name`
			definitions[variableId] = { name: `Set ${set.id} - Name` }
			values[variableId] = set.label
		}
	})

	//Master Variables
	definitions['volume'] = { name: `Master Volume` }
	definitions['mute'] = { name: `Master Mute` }

	return { definitions, values }
}
