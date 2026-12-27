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

export const UpgradeScripts: CompanionStaticUpgradeScript<ModuleConfig>[] = [convertPortsToNumbers, addMuteTileMode]
