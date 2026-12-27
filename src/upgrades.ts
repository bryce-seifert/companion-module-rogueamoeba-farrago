import type {
	CompanionStaticUpgradeProps,
	CompanionStaticUpgradeResult,
	CompanionStaticUpgradeScript,
	CompanionUpgradeContext,
} from '@companion-module/base'
import type { ModuleConfig } from './config.js'

/** The port config fields changed from text to number */
function convertPortsToNumbers(
	_context: CompanionUpgradeContext<ModuleConfig>,
	props: CompanionStaticUpgradeProps<ModuleConfig, undefined>,
): CompanionStaticUpgradeResult<ModuleConfig, undefined> {
	const { config } = props
	const needsUpgrade = config && (typeof config.port !== 'number' || typeof config.feedbackPort !== 'number')

	return {
		updatedConfig: needsUpgrade
			? {
					...config,
					port: Number(config.port) || 8090,
					feedbackPort: Number(config.feedbackPort) || 8091,
				}
			: null,
		updatedActions: [],
		updatedFeedbacks: [],
	}
}

/** The muteTile action could only mute, before it gained a mode */
function addMuteTileMode(
	_context: CompanionUpgradeContext<ModuleConfig>,
	props: CompanionStaticUpgradeProps<ModuleConfig, undefined>,
): CompanionStaticUpgradeResult<ModuleConfig, undefined> {
	const updatedActions = props.actions.filter((action) => action.actionId === 'muteTile' && !action.options.mode)
	for (const action of updatedActions) {
		action.options.mode = { isExpression: false, value: 'mute' }
	}

	return { updatedConfig: null, updatedActions, updatedFeedbacks: [] }
}

/** Tiles could only be chosen by their position, which was stored in the tile option */
function moveTileToPosition(
	_context: CompanionUpgradeContext<ModuleConfig>,
	props: CompanionStaticUpgradeProps<ModuleConfig, undefined>,
): CompanionStaticUpgradeResult<ModuleConfig, undefined> {
	const updatedActions = props.actions.filter(
		(action) => ['playTile', 'backTile', 'muteTile', 'tileVolume'].includes(action.actionId) && !action.options.tileBy,
	)
	const updatedFeedbacks = props.feedbacks.filter(
		(feedback) => ['tilePlaying', 'tileColor'].includes(feedback.feedbackId) && !feedback.options.tileBy,
	)

	for (const { options } of [...updatedActions, ...updatedFeedbacks]) {
		options.tileBy = { isExpression: false, value: 'position' }
		options.position = options.tile
		delete options.tile
	}

	return { updatedConfig: null, updatedActions, updatedFeedbacks }
}

/** Sets could only be chosen by their position, which was stored in the set option */
function moveSetToPosition(
	_context: CompanionUpgradeContext<ModuleConfig>,
	props: CompanionStaticUpgradeProps<ModuleConfig, undefined>,
): CompanionStaticUpgradeResult<ModuleConfig, undefined> {
	const updatedActions = props.actions.filter(
		(action) => ['setPosition', 'playSet'].includes(action.actionId) && !action.options.setBy,
	)
	const updatedFeedbacks = props.feedbacks.filter(
		(feedback) => feedback.feedbackId === 'setSelected' && !feedback.options.setBy,
	)

	for (const { options } of [...updatedActions, ...updatedFeedbacks]) {
		options.setBy = { isExpression: false, value: 'position' }
		options.position = options.set
		delete options.set
	}

	return { updatedConfig: null, updatedActions, updatedFeedbacks }
}

/** These could only use the selected set */
function addSelectedSetTarget(
	_context: CompanionUpgradeContext<ModuleConfig>,
	props: CompanionStaticUpgradeProps<ModuleConfig, undefined>,
): CompanionStaticUpgradeResult<ModuleConfig, undefined> {
	const updatedActions = props.actions.filter(({ actionId, options }) =>
		actionId === 'selectTile' ? !options.tileBy : ['playbackMode', 'setLayout'].includes(actionId) && !options.setBy,
	)

	for (const { actionId, options } of updatedActions) {
		if (actionId === 'selectTile') {
			options.tileBy = { isExpression: false, value: 'selectedSet' }
			options.selectedSetPosition = options.tile
			delete options.tile
		} else {
			options.setBy = { isExpression: false, value: 'selected' }
		}
	}

	return { updatedConfig: null, updatedActions, updatedFeedbacks: [] }
}

export const UpgradeScripts: CompanionStaticUpgradeScript<ModuleConfig>[] = [
	convertPortsToNumbers,
	addMuteTileMode,
	moveTileToPosition,
	moveSetToPosition,
	addSelectedSetTarget,
]
