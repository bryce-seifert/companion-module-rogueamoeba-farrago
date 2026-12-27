import type { CompanionVariableDefinitions } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getTileVariablePrefix } from './state.js'

// Tile and set variables depend on what is loaded in Farrago
export type VariablesSchema = {
	[variableId: string]: string | undefined
}

export function getVariables(self: FarragoInstance): CompanionVariableDefinitions<VariablesSchema> {
	const variables: CompanionVariableDefinitions<VariablesSchema> = {}

	//Title Variables
	self.tiles.forEach((tile) => {
		if (tile.label) {
			const variableName = getTileVariablePrefix(tile.id)
			variables[`${variableName}_name`] = { name: `Tile ${variableName} - Name` }
			variables[`${variableName}_icon`] = { name: `Tile ${variableName} - Icon` }
			variables[`${variableName}_duration`] = { name: `Tile ${variableName} - Duration` }
			variables[`${variableName}_remainingTime`] = { name: `Tile ${variableName} - Remaining Time` }

			self.setVariableValues({
				[`${variableName}_name`]: tile.label,
				[`${variableName}_icon`]: tile.icon,
				[`${variableName}_duration`]: self.secondsToMS(tile.duration),
				[`${variableName}_remainingTime`]: self.secondsToMS(tile.remainingTime),
			})
		}
	})

	//Set Variables
	self.sets.forEach((set) => {
		if (set.label) {
			const variableId = `set_${set.id}_name`
			variables[variableId] = { name: `Set ${set.id} - Name` }
			self.setVariableValues({ [variableId]: set.label })
		}
	})

	//Master Variables
	variables['volume'] = { name: `Master Volume` }
	variables['mute'] = { name: `Master Mute` }

	return variables
}
