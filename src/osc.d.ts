declare module 'osc' {
	import type { EventEmitter } from 'node:events'

	export type OSCValue = number | string | boolean

	export interface OSCMessage {
		address: string
		args: { type: string; value: OSCValue }[]
	}

	export interface UDPPortOptions {
		localAddress: string
		localPort: number
		broadcast?: boolean
		metadata?: boolean
	}

	class UDPPort extends EventEmitter<{
		ready: []
		message: [message: OSCMessage]
		error: [error: NodeJS.ErrnoException]
	}> {
		constructor(options: UDPPortOptions)
		open(): void
		close(): void
	}

	const osc: { UDPPort: typeof UDPPort }
	export default osc
	export type { UDPPort }
}
