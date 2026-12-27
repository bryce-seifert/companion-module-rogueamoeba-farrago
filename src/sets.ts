import type { CompanionInputFieldDropdown, CompanionInputFieldTextInput } from '@companion-module/base'
import type FarragoInstance from './main.js'
import { toAddressName, type TileSet } from './state.js'

export type SetTarget = {
	setBy: 'selected' | 'set' | 'position' | 'name'
	/** Uuid of the set */
	set: string
	/** Values which aren't in the choices arrive as strings */
	position: number | string
	name: string
}

export const PLAYBACK_MODE_CHOICES = [
	{ id: 0, label: 'Queued' },
	{ id: 1, label: 'Continuous' },
]

/** Get the OSC address of the set chosen in the options, or undefined if none is */
export function getSetAddress(target: SetTarget): string | undefined {
	switch (target.setBy) {
		case 'selected':
			return '/set/selected'
		case 'set':
			return target.set ? `/set/${target.set.toUpperCase()}` : undefined
		case 'position':
			return target.position === '' ? undefined : `/set/${target.position}`
		case 'name':
			return target.name ? `/set/${toAddressName(target.name)}` : undefined
	}
}

/** Get the known sets which the options control */
export function getTargetSets(self: FarragoInstance, target: SetTarget): TileSet[] {
	return self.sets.filter((set) => {
		switch (target.setBy) {
			case 'selected':
				return set.id === self.status.selectedSet
			case 'set':
				return !!set.uuid && set.uuid === target.set.toUpperCase()
			case 'position':
				return target.position !== '' && set.id === Number(target.position)
			case 'name':
				return !!set.label && toAddressName(set.label) === toAddressName(target.name)
		}
	})
}

/** Get the options which target a set, by its position if Farrago has not reported its uuid */
export function getSetTarget(set: TileSet): SetTarget {
	return set.uuid
		? { setBy: 'set', set: set.uuid, position: '', name: '' }
		: { setBy: 'position', set: '', position: set.id, name: '' }
}

export function getSetOptions(
	self: FarragoInstance,
	/** Whether the selected set can be chosen, which is then the default */
	includeSelected: boolean,
): (
	| CompanionInputFieldDropdown<'setBy' | 'set', string>
	| CompanionInputFieldDropdown<'position', number>
	| CompanionInputFieldTextInput<'name'>
)[] {
	const namedSets = self.sets.filter((set) => set.label)
	const sets = namedSets.flatMap(({ uuid, label = '' }) => (uuid ? [{ id: uuid, label }] : []))
	const positions = namedSets.map(({ id, label }) => ({ id, label: `${id}: ${label}` }))

	return [
		{
			id: 'setBy',
			type: 'dropdown',
			label: 'Find set by',
			default: includeSelected ? 'selected' : 'set',
			choices: [
				...(includeSelected ? [{ id: 'selected', label: 'Selected set' }] : []),
				{ id: 'set', label: 'Set' },
				{ id: 'position', label: 'Position' },
				{ id: 'name', label: 'Name' },
			],
			description: 'Set follows the set when it is moved or renamed. Position uses whichever set is there at the time',
			disableAutoExpression: true,
		},
		// Sets are discovered at runtime, so saved values must still work before Farrago has reported them
		{
			id: 'set',
			type: 'dropdown',
			label: 'Set',
			default: sets[0]?.id ?? '',
			choices: sets,
			allowInvalidValues: true,
			expressionDescription: 'The UUID of the set',
			isVisibleExpression: `$(options:setBy) == 'set'`,
		},
		{
			id: 'position',
			type: 'dropdown',
			label: 'Position',
			default: 0,
			choices: positions,
			allowInvalidValues: true,
			expressionDescription: 'The position of the set, where the first is 0',
			isVisibleExpression: `$(options:setBy) == 'position'`,
		},
		{
			id: 'name',
			type: 'textinput',
			label: 'Name',
			default: '',
			useVariables: true,
			description: 'The name of the set in Farrago. Use a name which only one set has',
			isVisibleExpression: `$(options:setBy) == 'name'`,
		},
	]
}
