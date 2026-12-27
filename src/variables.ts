import type { CompanionVariableDefinitions } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { getTileVariablePrefix } from './state.js'
import { getSetName, getTilesByPosition, getTilesByUuid } from './tiles.js'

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
	for (const tile of [...getTilesByPosition(self), ...getTilesByUuid(self)]) {
		const prefix = getTileVariablePrefix(tile.id)
		// The name makes a uuid recognisable, while positions keep their name as the tile there changes
		const name = tile.kind === 'uuid' ? `Tile ${tile.label} (${getSetName(self, tile)})` : `Tile ${prefix}`

		definitions[`${prefix}_name`] = { name: `${name} - Name` }
		definitions[`${prefix}_icon`] = { name: `${name} - Icon` }
		definitions[`${prefix}_volume`] = { name: `${name} - Volume` }
		definitions[`${prefix}_duration`] = { name: `${name} - Duration` }
		definitions[`${prefix}_remainingTime`] = { name: `${name} - Remaining Time` }

		values[`${prefix}_name`] = tile.label
		values[`${prefix}_icon`] = tile.icon
		values[`${prefix}_volume`] = self.volumeToPercent(tile.volume)
		values[`${prefix}_duration`] = self.secondsToMS(tile.duration)
		values[`${prefix}_remainingTime`] = self.secondsToMS(tile.remainingTime)
	}

	//Set Variables
	self.sets.forEach((set) => {
		if (set.label) {
			const variableId = `set_${set.id}_name`
			definitions[variableId] = { name: `Set ${set.id} - Name` }
			values[variableId] = set.label

			if (set.uuid) {
				const uuidVariableId = `set_${set.uuid}_name`
				definitions[uuidVariableId] = { name: `Set ${set.label} - Name` }
				values[uuidVariableId] = set.label
			}
		}
	})

	//Master Variables
	definitions['volume'] = { name: `Master Volume` }
	definitions['mute'] = { name: `Master Mute` }

	return { definitions, values }
}
