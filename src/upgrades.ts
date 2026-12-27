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

export const UpgradeScripts: CompanionStaticUpgradeScript<ModuleConfig>[] = [convertPortsToNumbers]
