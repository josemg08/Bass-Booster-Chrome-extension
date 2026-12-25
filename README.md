# Bass Booster

One switch that boosts the bass of the current Chrome tab.

![Popup, off and on](images/popup.png)

The toolbar icon shows **ON** while a tab is boosted.

![Toolbar badge](images/toolbar.png)

## Install

1. Download this repository (Code, then Download ZIP) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.
4. Open a tab that is playing audio, click the Bass Booster icon and flip the switch.

Needs Chrome 116 or newer. Only one extension can capture a tab, so turn other audio boosters off.

## Tune

Edit `config.js`, then reload the extension. It sets the boost strength and the frequency.

## Privacy

No data is collected or sent anywhere. Audio is processed on your computer and never recorded.

## Test checklist

- A bass-heavy song is clearly stronger with the switch on, and normal with it off.
- A loud song does not crackle.
- YouTube fullscreen works in and out.
- The boost stays after changing video, and stops when the tab closes.
- `chrome://` pages show a short error.
