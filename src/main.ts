import { InstanceBase, InstanceStatus, type SomeCompanionConfigField } from '@companion-module/base'
import OSC, { type OSCMessage, type UDPPort } from 'osc'
import { getActions, type ActionsSchema } from './actions.js'
import { getConfigFields, type ModuleConfig } from './config.js'
import { getFeedbacks, type FeedbacksSchema } from './feedbacks.js'
import { getPresets } from './presets.js'
import { getTileVariablePrefix, type FarragoStatus, type Tile, type TileSet } from './state.js'
import { UpgradeScripts } from './upgrades.js'
import { getVariables, type VariablesSchema } from './variables.js'

export type ModuleSchema = {
	config: ModuleConfig
	secrets: undefined
	actions: ActionsSchema
	feedbacks: FeedbacksSchema
	variables: VariablesSchema
}

export { UpgradeScripts }

export default class FarragoInstance extends InstanceBase<ModuleSchema> {
	config!: ModuleConfig // Set in init()
	listener: UDPPort | undefined
	tiles: Tile[] = []
	sets: TileSet[] = []
	status: FarragoStatus = {}

	async init(config: ModuleConfig): Promise<void> {
		this.config = config
		this.updateStatus(InstanceStatus.Connecting)

		this.initOSC()

		this.initActions()
		this.initFeedbacks()
		this.initVariables()
		this.initPresets()
	}

	async destroy(): Promise<void> {
		if (this.listener) {
			this.listener.close()
		}

		this.log('debug', 'destroy')
	}

	async configUpdated(config: ModuleConfig): Promise<void> {
		this.config = config
		this.initOSC()
	}

	getConfigFields(): SomeCompanionConfigField[] {
		return getConfigFields()
	}

	initVariables(): void {
		this.setVariableDefinitions(getVariables(this))
	}

	initFeedbacks(): void {
		this.setFeedbackDefinitions(getFeedbacks(this))
	}

	initPresets(): void {
		const { structure, presets } = getPresets(this)
		this.setPresetDefinitions(structure, presets)
	}

	initActions(): void {
		this.setActionDefinitions(getActions(this))
	}

	sendCommand(command: string, value?: number): void {
		this.oscSend(this.config.host, this.config.port, command, value === undefined ? [] : [{ type: 'i', value }])
	}

	initOSC(): void {
		this.tiles = []
		this.sets = []
		this.status = {}
		if (this.listener) {
			this.listener.close()
		}

		this.listener = new OSC.UDPPort({
			localAddress: '0.0.0.0',
			localPort: this.config.feedbackPort,
			broadcast: true,
			metadata: true,
		})

		this.listener.open()
		this.listener.on('ready', () => {
			this.updateStatus(InstanceStatus.Ok)
			this.sendCommand('/ping')
		})
		this.listener.on('error', (err) => {
			if (err.code == 'EADDRINUSE') {
				this.log('error', `Error: Selected feedback port ${err.message.split(':')[1]} is already in use.`)
				this.updateStatus(InstanceStatus.BadConfig, 'Feedback port conflict')
			}
		})

		this.listener.on('message', (message) => {
			if (message) {
				this.processMessage(message)
			}
		})
	}

	processMessage(message: OSCMessage): void {
		const value = message.args[0]?.value
		const address = message.address

		const tileMatch = address.match(/(\/set\/\d+\/tile\/\d+\/\d+)\/([A-Za-z]+)$/)
		const selectedTileMatch = address.match(/\/set\/selected\/tile\/(\d+\/\d+)\/select+$/)
		const setTitleMatch = address.match(/\/set\/(\d+)\/title+$/)
		const setSelectMatch = address.match(/\/set\/(\d+)\/select+$/)

		if (tileMatch) {
			this.processTileMessage(tileMatch[1], tileMatch[2], value)
		} else if (selectedTileMatch && value) {
			this.status.selected = selectedTileMatch[1]
		} else if (setTitleMatch && value) {
			const setPosition = parseInt(setTitleMatch[1])
			const label = value as string
			const set = this.sets.find((set) => set.id === setPosition)

			if (set) {
				set.label = label
			} else {
				this.sets.push({ id: setPosition, label })
				this.updateCompanionInternals()
			}
		} else if (setSelectMatch) {
			if (value) {
				this.status.selectedSet = parseInt(setSelectMatch[1])
				this.checkFeedbacks('setSelected')
			}
		} else if (address.includes('/master/')) {
			const prop = address.replaceAll('/master/', '')

			switch (prop) {
				case 'mute':
					this.status.mute = value === 1
					this.checkFeedbacks('mute')
					this.setVariableValues({ mute: this.status.mute ? 'Muted' : 'Unmuted' })
					break
				case 'toggleAB':
					this.status.toggleAB = value as number
					this.checkFeedbacks('volumeAB')
					break
				case 'volume':
					this.status.volume = Math.round((value as number) * 100)
					this.setVariableValues({ volume: `${this.status.volume}%` })
					break
			}
		}
	}

	processTileMessage(id: string, prop: string, value: OSCMessage['args'][number]['value'] | undefined): void {
		const variableName = getTileVariablePrefix(id)
		const tile = this.tiles.find((tile) => tile.id === id)

		if (!tile) {
			this.tiles.push({ id, [prop]: value })
			return
		}

		switch (prop) {
			case 'title':
				if (tile.label !== value) {
					tile.label = value as string
					this.updateCompanionInternals()
					this.setVariableValues({ [`${variableName}_name`]: tile.label })
				}
				break
			case 'play':
				if (tile.play !== value) {
					tile.play = value as boolean
					this.checkFeedbacks('tilePlaying', 'playing')
				}
				break
			case 'color':
				if (tile.color !== value) {
					tile.color = value as number
					this.checkFeedbacks('tileColor')
				}
				break
			case 'icon':
				if (tile.icon !== value) {
					tile.icon = value as string
					this.setVariableValues({ [`${variableName}_icon`]: tile.icon })
				}
				break
			case 'duration':
				if (tile.duration !== value) {
					tile.duration = value as number
					this.setVariableValues({ [`${variableName}_duration`]: this.secondsToMS(tile.duration) })
				}
				break
			case 'remainingTime': {
				const seconds = Math.round(value as number)
				if (tile.remainingTime !== seconds) {
					tile.remainingTime = seconds
					this.setVariableValues({ [`${variableName}_remainingTime`]: this.secondsToMS(seconds) })
				}
				break
			}
		}
	}

	updateCompanionInternals(): void {
		//Sort tiles by set, then x position, then y position
		this.tiles.sort((a, b) =>
			a.id.localeCompare(b.id, undefined, {
				numeric: true,
			}),
		)

		this.sets.sort((a, b) => a.id - b.id)

		this.initActions()
		this.initPresets()
		this.initFeedbacks()
		this.initVariables()
	}

	secondsToMS(s: number | undefined): string {
		const time = Math.round(Number(s))
		const minutes = Math.floor(time / 60)
		const seconds = time - minutes * 60
		return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
	}
}
