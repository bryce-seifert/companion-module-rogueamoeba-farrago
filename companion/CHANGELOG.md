# Changelog

All notable changes to this module are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - Unreleased

### Added

- Action and feedback options can now use expressions
- Tile Volume action, to set, increase or decrease the volume of a tile
- Fade Out Tile, Solo Tile, Loop Tile, Set Master Volume and Reset Set actions
- Presets to set the master volume, and to solo, loop or fade out each tile
- Tile Muted, Tile Solo, Tile Loop and Tile Fading Out feedbacks
- Variables for the volume of each tile
- Tile actions and feedbacks can find a tile by its UUID, position or name. By UUID, a button should keep controlling the same tile when it is moved or renamed. Existing buttons keep using the position
- Select Set, Play Set and Set Selected can find a set by its UUID, position or name in the same way
- Select Tile, List Playback Mode and Set Layout can use any tile or set, not only the selected set. Existing buttons keep using the selected set
- List Playback Mode feedback
- Variables for each tile and set by its UUID, alongside the ones by position
- Mute Tile is now Mute / Unmute Tile, and can also unmute or toggle. Existing buttons keep muting

### Changed

- Requires Companion 5.1 or later
- The input and output ports are now number fields. Existing connections are converted automatically
- Tile and set presets now find their tile or set by its UUID instead of its position
- Rewritten in TypeScript, using version 2.2 of the Companion module API

### Fixed

- The module's link for reporting bugs
- Custom Command can now send decimal values, instead of cutting them down to whole numbers
- Tile names, icons and times could stay blank after connecting
- Renaming a set in Farrago now updates its variable and dropdown entries
- Tiles and sets removed from Farrago are now removed from the module after a few minutes
- Play Selected no longer sends an invalid command when no tile is selected
- Select Set now changes the selected set. Farrago ignored the address it used before
- The connection status now shows whether Farrago is responding, and the module connects when Farrago is started later
- The Tile Playing and Tile Color feedbacks were named "Title"

## [1.4.0] - 2025-02-16

### Added

- Actions: List Playback Mode, Set Layout
- The IP address now defaults to `127.0.0.1` on new connections

### Changed

- Presets use fixed text sizes and line breaks instead of automatic sizing
- The module now uses the Node 22 runtime

## [1.3.1] - 2024-08-26

### Changed

- Updated dependencies

## [1.3.0] - 2024-03-25

### Added

- Actions: Select Tile in Current Set, Play Set, Custom Command

## [1.2.0] - 2024-03-17

### Added

- Actions: Select Set, Reset List, Master Unmute, Master Mute Toggle
- Feedbacks: Set Selected, Master Mute, Volume A/B Status
- Variables for tile duration and remaining time, set names, master volume and master mute
- Presets for transport controls, master volume, mute, A/B and selecting sets

### Changed

- Tile presets are grouped by set

### Removed

- The Stop All Icon preset

### Fixed

- The Toggle A/B action now switches between A and B, instead of always sending the same value

## [1.1.0] - 2024-01-12

### Added

- Action: Play Selected
- Feedback: Playing, active when any tile is playing

## [1.0.0] - 2023-11-01

### Added

- Initial release, with tile, transport and master volume actions, tile playing and tile color feedbacks, tile name and icon variables, and presets

[2.0.0]: https://github.com/bitfocus/companion-module-rogueamoeba-farrago/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/bitfocus/companion-module-rogueamoeba-farrago/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/bitfocus/companion-module-rogueamoeba-farrago/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/bitfocus/companion-module-rogueamoeba-farrago/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/bitfocus/companion-module-rogueamoeba-farrago/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/bitfocus/companion-module-rogueamoeba-farrago/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/bitfocus/companion-module-rogueamoeba-farrago/releases/tag/v1.0.0
