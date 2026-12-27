## Rogue Amoeba Farrago

Controls the soundboard app [Farrago](https://rogueamoeba.com/farrago/) from Rogue Amoeba.

**Requirements**

- Requires Farrago 2

**Basic Configuration**

- In Farrago > Settings > Controllers, under the OSC section, enable the checkbox next to `OSC Input` and `OSC Output`
- Select `Manual` for the dropdown next to `OSC Output`
- Enter the IP address of your Companion computer under `Outgoing Address`
- Take note of the OSC Input IP address, input port, and outgoing port. By default, these values
- In the configuration page for the Farrago module in Companion, enter the settings to match the Farrago OSC section

**Choosing a tile or set**

Tile actions and feedbacks can find their tile in three ways:

- `Tile` controls one specific tile, wherever it is in Farrago
- `Position` controls whichever tile is at that position in the set
- `Name` controls every tile with that name, and can use variables. `Tile Playing` is active if any of them is playing

Set actions and feedbacks can find their set by `Set`, `Position` or `Name` in the same way. Use a name which only one set has. `List Playback Mode` and `Set Layout` can also use the selected set. Farrago only changes the playback mode of sets which use the list layout.

![Farrago](images/farrago-ui.png?raw=true 'Farrago')
