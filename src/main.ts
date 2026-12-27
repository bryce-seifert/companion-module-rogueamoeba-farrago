import { InstanceBase, InstanceStatus, type SomeCompanionConfigField } from '@companion-module/base'
import OSC, { type OSCMessage, type UDPPort } from 'osc'
import { getActions, type ActionsSchema } from './actions.js'
import { getConfigFields, type ModuleConfig } from './config.js'
import { getFeedbacks, type FeedbacksSchema } from './feedbacks.js'
import { getPresets } from './presets.js'
import { getTileVariablePrefix, type FarragoStatus, type Tile, type TileKind, type TileSet } from './state.js'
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

const CHECK_INTERVAL = 5_000
// Every refresh makes Farrago resend its entire state, so only do it occasionally and while it is quiet
const REFRESH_INTERVAL = 60_000
// UDP can lose messages, so don't treat something as removed after a single refresh
const MAX_MISSED_REFRESHES = 2
// Part of every reply to /ping. Other messages can be caused by another controller, while Farrago is ignoring this one
const STATUS_REPLY_ADDRESS = '/list/crossfadeDuration'
// Discovering tiles causes many changes at once, and applying them redefines everything
const UPDATE_DELAY = 100

const TILE_FEEDBACKS = ['tilePlaying', 'tileMuted', 'tileSolo', 'tileLoop', 'tileFading', 'tileColor'] as const

const UUID_REGEX = /^[0-9A-F]{8}(-[0-9A-F]{4}){3}-[0-9A-F]{12}$/i

export default class FarragoInstance extends InstanceBase<ModuleSchema> {
	config!: ModuleConfig // Set in init()
	listener: UDPPort | undefined
	/** Every tile, by its OSC address */
	tiles = new Map<string, Tile>()
	sets: TileSet[] = []
	status: FarragoStatus = {}
	private checkTimer: NodeJS.Timeout | undefined
	private updateTimer: NodeJS.Timeout | undefined
	private connected = false
	private lastPing = 0
	private lastMessage = 0
	private lastReply = 0

	async init(config: ModuleConfig): Promise<void> {
		this.config = config

		this.initOSC()

		this.initActions()
		this.initFeedbacks()
		this.initVariables()
		this.initPresets()
	}

	async destroy(): Promise<void> {
		clearInterval(this.checkTimer)
		this.cancelUpdate()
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
		const { definitions, values } = getVariables(this)
		this.setVariableDefinitions(definitions)
		this.setVariableValues(values)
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
		const args = value === undefined ? [] : [{ type: Number.isInteger(value) ? ('i' as const) : ('f' as const), value }]
		this.oscSend(this.config.host, this.config.port, command, args)
	}

	setTileVariable(tile: Tile, variable: string, value: string): void {
		this.setVariableValues({ [`${getTileVariablePrefix(tile.id)}_${variable}`]: value })
	}

	setTileVolume(tileId: string, volume: number): void {
		const tile = this.tiles.get(tileId)

		// Farrago accepts any value, even negative or 1000%, so limit it here. Tiles already above 100% may stay there
		const max = Math.max(tile?.volume ?? 1, 1)
		const value = Math.min(Math.max(volume, 0), max)
		this.oscSend(this.config.host, this.config.port, `${tileId}/volume`, [{ type: 'f', value }])

		// Don't wait for Farrago to report the change, so that quick repeated adjustments add up
		if (tile) this.updateTileVolume(tile, value)
	}

	updateTileVolume(tile: Tile, volume: number): void {
		if (tile.volume !== volume) {
			tile.volume = volume
			this.setTileVariable(tile, 'volume', this.volumeToPercent(volume))
		}
	}

	initOSC(): void {
		this.tiles.clear()
		this.sets = []
		this.status = {}
		this.connected = false
		clearInterval(this.checkTimer)
		this.cancelUpdate()
		this.updateStatus(InstanceStatus.Connecting)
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
			this.requestStatus()
			this.checkTimer = setInterval(() => this.checkConnection(), CHECK_INTERVAL)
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

	requestStatus(): void {
		this.lastPing = Date.now()
		this.sendCommand('/ping')
	}

	checkConnection(): void {
		const now = Date.now()

		if (this.connected) {
			if (now - this.lastPing < REFRESH_INTERVAL || now - this.lastMessage < CHECK_INTERVAL) return

			if (this.lastReply < this.lastPing) {
				this.connected = false
				this.updateStatus(InstanceStatus.ConnectionFailure, 'No response from Farrago')
			} else {
				this.removeMissing()
			}
		}

		this.requestStatus()
	}

	/** Forget tiles and sets which Farrago has stopped reporting */
	removeMissing(): void {
		const isPresent = (item: Tile | TileSet) => item.missed < MAX_MISSED_REFRESHES
		const items = [...this.tiles.values(), ...this.sets]
		for (const item of items) item.missed++

		if (!items.every(isPresent)) {
			this.tiles = new Map([...this.tiles].filter(([, tile]) => isPresent(tile)))
			this.sets = this.sets.filter(isPresent)
			this.scheduleUpdate()
			this.checkFeedbacks(...TILE_FEEDBACKS, 'playing')
		}
	}

	processMessage(message: OSCMessage): void {
		this.lastMessage = Date.now()
		if (message.address === STATUS_REPLY_ADDRESS) {
			this.lastReply = this.lastMessage
			if (!this.connected) {
				this.connected = true
				this.updateStatus(InstanceStatus.Ok)
			}
		}

		const value = message.args[0]?.value
		const address = message.address

		const positionMatch = address.match(/^(\/set\/(\d+)\/tile\/\d+\/\d+)\/([A-Za-z]+)$/)
		const tileMatch = address.match(/^\/tile\/([^/]+)\/([A-Za-z]+)$/)
		const tileSetMatch = address.match(/^\/set\/(\d+)\/tile\/([^/]+)\/title$/)
		const selectedTileMatch = address.match(/\/set\/selected\/tile\/(\d+\/\d+)\/select+$/)
		const setTitleMatch = address.match(/\/set\/(\d+)\/title+$/)
		const setPositionMatch = address.match(/^\/set\/([^/]+)\/position$/)
		const setPlaybackModeMatch = address.match(/^\/set\/(\d+)\/playbackMode$/)
		const setSelectMatch = address.match(/\/set\/(\d+)\/select+$/)

		if (positionMatch) {
			const tile = this.getOrAddTile(positionMatch[1], 'position')
			tile.setId = parseInt(positionMatch[2])
			this.processTileMessage(tile, positionMatch[3], value)
		} else if (tileMatch && UUID_REGEX.test(tileMatch[1])) {
			const tile = this.getOrAddTile(`/tile/${tileMatch[1]}`, 'uuid')
			this.processTileMessage(tile, tileMatch[2], value)
		} else if (tileSetMatch && UUID_REGEX.test(tileSetMatch[2])) {
			const tile = this.getOrAddTile(`/tile/${tileSetMatch[2]}`, 'uuid')
			const setId = parseInt(tileSetMatch[1])
			if (tile.setId !== setId) {
				tile.setId = setId
				this.scheduleUpdate()
			}
		} else if (selectedTileMatch) {
			if (value) {
				this.status.selected = selectedTileMatch[1]
			} else if (this.status.selected === selectedTileMatch[1]) {
				this.status.selected = undefined
			}
		} else if (setTitleMatch && value) {
			const set = this.getOrAddSet(parseInt(setTitleMatch[1]))
			set.missed = 0
			if (set.label !== value) {
				set.label = value as string
				this.scheduleUpdate()
			}
		} else if (setPositionMatch && UUID_REGEX.test(setPositionMatch[1])) {
			const uuid = setPositionMatch[1]
			const set = this.getOrAddSet(value as number)
			if (set.uuid !== uuid) {
				for (const other of this.sets) {
					if (other.uuid === uuid) other.uuid = undefined
				}
				set.uuid = uuid
				this.scheduleUpdate()
			}
		} else if (setPlaybackModeMatch) {
			const set = this.getOrAddSet(parseInt(setPlaybackModeMatch[1]))
			if (set.playbackMode !== value) {
				set.playbackMode = value as number
				this.checkFeedbacks('playbackMode')
			}
		} else if (setSelectMatch) {
			if (value) {
				this.status.selectedSet = parseInt(setSelectMatch[1])
				this.checkFeedbacks('setSelected', 'playbackMode')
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

	getOrAddSet(id: number): TileSet {
		let set = this.sets.find((set) => set.id === id)

		if (!set) {
			set = { id, missed: 0 }
			this.sets.push(set)
		}
		return set
	}

	getOrAddTile(id: string, kind: TileKind): Tile {
		let tile = this.tiles.get(id)

		if (!tile) {
			tile = { id, kind, missed: 0 }
			this.tiles.set(id, tile)
		}
		tile.missed = 0
		return tile
	}

	processTileMessage(tile: Tile, prop: string, value: OSCMessage['args'][number]['value'] | undefined): void {
		switch (prop) {
			case 'title':
				if (tile.label !== value) {
					tile.label = value as string
					this.setTileVariable(tile, 'name', tile.label)
					this.scheduleUpdate()
				}
				break
			case 'play':
				if (tile.play !== value) {
					tile.play = value as boolean
					this.checkFeedbacks('tilePlaying', 'playing')
				}
				break
			case 'mute':
				if (tile.mute !== value) {
					tile.mute = value as boolean
					this.checkFeedbacks('tileMuted')
				}
				break
			case 'solo':
				if (tile.solo !== value) {
					tile.solo = value as boolean
					this.checkFeedbacks('tileSolo')
				}
				break
			case 'loop':
				if (tile.loop !== value) {
					tile.loop = value as boolean
					this.checkFeedbacks('tileLoop')
				}
				break
			case 'fadeOut':
				if (tile.fadeOut !== value) {
					tile.fadeOut = value as boolean
					this.checkFeedbacks('tileFading')
				}
				break
			case 'volume':
				this.updateTileVolume(tile, value as number)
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
					this.setTileVariable(tile, 'icon', tile.icon)
				}
				break
			case 'duration':
				if (tile.duration !== value) {
					tile.duration = value as number
					this.setTileVariable(tile, 'duration', this.secondsToMS(tile.duration))
				}
				break
			case 'remainingTime': {
				const seconds = Math.round(value as number)
				if (tile.remainingTime !== seconds) {
					tile.remainingTime = seconds
					this.setTileVariable(tile, 'remainingTime', this.secondsToMS(seconds))
				}
				break
			}
		}
	}

	scheduleUpdate(): void {
		this.updateTimer ??= setTimeout(() => {
			this.updateTimer = undefined
			this.updateCompanionInternals()
		}, UPDATE_DELAY)
	}

	cancelUpdate(): void {
		clearTimeout(this.updateTimer)
		this.updateTimer = undefined
	}

	updateCompanionInternals(): void {
		this.sets.sort((a, b) => a.id - b.id)

		this.initActions()
		this.initPresets()
		this.initFeedbacks()
		this.initVariables()

		// These depend on the names and positions of tiles and sets
		this.checkFeedbacks(...TILE_FEEDBACKS, 'setSelected', 'playbackMode')
	}

	volumeToPercent(volume: number | undefined): string {
		return volume === undefined ? '' : `${Math.round(volume * 100)}%`
	}

	secondsToMS(s: number | undefined): string {
		if (s === undefined) return ''

		const time = Math.round(s)
		const minutes = Math.floor(time / 60)
		const seconds = time - minutes * 60
		return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
	}
}
