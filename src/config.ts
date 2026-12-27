import { Regex, type SomeCompanionConfigField } from '@companion-module/base'

export type ModuleConfig = {
	host: string
	port: number
	feedbackPort: number
}

export function getConfigFields(): SomeCompanionConfigField[] {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'IP Address',
			width: 4,
			default: '127.0.0.1',
			regex: Regex.IPV4,
		},
		{
			type: 'number',
			id: 'port',
			label: 'Farrago Input Port',
			width: 4,
			default: 8090,
			min: 1,
			max: 65535,
		},
		{
			type: 'number',
			id: 'feedbackPort',
			label: 'Farrago Output Port',
			width: 4,
			default: 8091,
			min: 1,
			max: 65535,
		},
	]
}
