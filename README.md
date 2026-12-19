<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="branding/wordmark-dark.svg">
    <img src="branding/wordmark-light.svg" width="420" alt="Tessera">
  </picture>
</p>

<p align="center">
  <strong>Custom ESP32 firmware for the Ulanzi TC001 pixel clock.</strong><br>
  The time, your sensors and your notifications, one tile at a time.
</p>

<p align="center">
  <a href="https://adamz11.github.io/Tessera/"><img src="https://img.shields.io/badge/install-web%20installer-1D9E75" alt="Web installer"></a>
  <a href="https://github.com/AdamZ11/Tessera/actions/workflows/pages.yml"><img src="https://github.com/AdamZ11/Tessera/actions/workflows/pages.yml/badge.svg" alt="Installer site"></a>
  <img src="https://img.shields.io/badge/status-early%20development-EF9F27" alt="Status: early development">
  <img src="https://img.shields.io/badge/platform-ESP32-378ADD" alt="Platform: ESP32">
</p>

<p align="center">
  <a href="#installing">Install</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="#hardware">Hardware</a> ·
  <a href="branding/BRAND.md">Branding</a>
</p>

---

## What is Tessera?

A *tessera* is a single tile of a mosaic. On its own it is just a small square
of colour; put enough of them together and a picture appears.

Tessera treats the Ulanzi TC001's 32×8 LED matrix the same way. Every screen is
a small mosaic: a clock, a temperature reading, a notification from your smart
home, a timer. Each one is a tile that falls into place, and the clock cycles
through them so you can see what matters at a glance.

The goal is firmware that feels designed rather than assembled: a consistent
look across every app, a setup that takes a minute in the browser, and an open
codebase that is easy to extend with your own tiles.

> [!NOTE]
> Tessera is in early development. The branding and the web installer are
> ready; the firmware itself is not yet. Everything under
> [Roadmap](#roadmap) that isn't ticked is planned, not working.

## Highlights

- **Glanceable by design.** Every app is built for a 32×8 display first, with
  a shared visual language: mosaic transitions, a fixed palette and a readable
  3×5 pixel font.
- **One-click install.** Flash it straight from Chrome or Edge over USB, with
  no toolchain on your computer.
- **Smart-home friendly.** Notifications over MQTT and HTTP, with Home Assistant
  integration as a first-class target.
- **Comfortable in any room.** Automatic brightness from the built-in light
  sensor and a dim night mode.
- **Works off the grid.** The on-board RTC keeps time without Wi-Fi, and the
  battery level is always one tap away.

## Roadmap

- [x] Name, logo and brand assets
- [x] Web installer and GitHub Pages deployment
- [x] Device API draft, web interface prototype and Android app sketch
- [ ] Firmware skeleton (PlatformIO, display driver, buttons)
- [ ] Boot screen and clock app
- [ ] Automatic brightness and night mode
- [ ] App rotation with the three buttons
- [ ] Wi-Fi setup through a captive portal
- [ ] Web interface for settings
- [ ] Over-the-air updates
- [ ] MQTT and HTTP notifications, Home Assistant integration
- [ ] Battery level display and low-battery warning
- [ ] Extra tiles: weather, calendar, timers and more

## Installing

1. **Back up the stock firmware.** Without a backup it is hard to return to the
   original state:

   ```
   esptool.py read_flash 0 0x400000 tc001-stock-backup.bin
   ```

2. **Open the [web installer](https://adamz11.github.io/Tessera/)** in Chrome or
   Edge on a desktop computer.
3. **Connect the clock** with a USB-C cable that carries data, then click
   **Connect and install** and pick the clock's serial port.
4. **Follow the setup on the clock** after it restarts.

The install button appears on the installer page once the first firmware build
is published. To go back to the stock firmware later:

```
esptool.py write_flash 0 tc001-stock-backup.bin
```

## Hardware

The Ulanzi TC001 is an ESP32-based pixel clock. Pin numbers below are the ones
documented by the community for this device.

| Part | Details | Pin |
| --- | --- | --- |
| MCU | ESP32 (WROOM-32), Wi-Fi and Bluetooth | |
| Display | 32×8 WS2812B matrix, 256 LEDs | GPIO32 |
| Buttons | Left, middle, right | GPIO26, GPIO27, GPIO14 |
| Buzzer | Passive | GPIO15 |
| Light sensor | Photoresistor | GPIO35 |
| Temperature and humidity | I²C sensor | SDA GPIO21, SCL GPIO22 |
| Real-time clock | DS1307 | I²C |
| Battery | About 4400 mAh, voltage readable on ADC | GPIO34 |

## Project structure

```
.
├── branding/         Logo, wordmark, palette and the generator that builds them
├── docs/api.md       The clock's HTTP and WebSocket API
├── webui/            Web interface served by the clock (runs as a demo on its own)
├── design/android/   Clickable design sketch of the Android app
├── site/             Web installer, deployed to GitHub Pages
└── .github/workflows Builds the firmware (once it exists) and deploys the site
```

The web interface and the Android sketch both talk to the API in
[`docs/api.md`](docs/api.md). Opened without a clock, they fall back to a
built-in demo clock, so you can try them in any browser:

```
python -m http.server 8000
```

then open `http://localhost:8000/webui/` or `http://localhost:8000/design/android/`.

## Branding

The logo is a "T" built from mosaic tiles in three shades, with one amber accent
tile where the bar meets the stem. On the clock it becomes the first letter of
the boot-screen wordmark, which fills the 32×8 matrix exactly.

![#1D9E75](https://img.shields.io/badge/-%231D9E75-1D9E75)
![#378ADD](https://img.shields.io/badge/-%23378ADD-378ADD)
![#5DCAA5](https://img.shields.io/badge/-%235DCAA5-5DCAA5)
![#EF9F27](https://img.shields.io/badge/-%23EF9F27-EF9F27)

Every asset is generated from one pattern in
[`branding/generate.py`](branding/generate.py). See
[`branding/BRAND.md`](branding/BRAND.md) for the details.

## Contributing

Ideas, bug reports and pull requests are welcome. Open an issue to discuss a new
tile or feature before starting on a larger change.

## License

Not chosen yet.

---

<sub>Tessera is an independent project and is not affiliated with or endorsed by
Ulanzi. Flashing custom firmware is at your own risk.</sub>
