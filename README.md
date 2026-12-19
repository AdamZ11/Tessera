<p align="center">
  <img src="branding/logo.svg" width="96" alt="Tessera logo">
</p>

<h1 align="center">Tessera</h1>

<p align="center">
  Custom ESP32 firmware for the Ulanzi TC001 pixel clock.<br>
  <a href="https://adamz11.github.io/Tessera/"><strong>Install from your browser</strong></a>
</p>

---

Tessera turns the Ulanzi TC001's 32×8 LED matrix into a small mosaic of
glanceable information: the time, sensor readings, notifications and little
apps, each one a tile that falls into place.

> **Status:** early development. Nothing is ready to flash yet. The features
> below are the plan, not what works today.

## Planned features

- Clock and date, with automatic brightness from the light sensor
- Rotating apps you switch between with the three buttons
- Notifications over MQTT and HTTP, with Home Assistant integration
- Web interface for setup, with a captive portal on first boot
- Over-the-air updates
- Battery level display and low-battery warning

## Hardware

| Part | Details |
| --- | --- |
| MCU | ESP32 (WROOM-32) |
| Display | 32×8 WS2812B matrix, 256 LEDs |
| Inputs | 3 buttons |
| Sensors | Light sensor, temperature and humidity sensor |
| Other | Buzzer, DS1307 RTC, 4400 mAh battery |

## Installing

Open the [web installer](https://adamz11.github.io/Tessera/) in Chrome or Edge
on a desktop computer, connect the clock over USB-C and click
**Connect and install**. The installer is built on
[ESP Web Tools](https://esphome.github.io/esp-web-tools/) and lives in
[`site/`](site/). The install button appears once the first firmware build is
published.

Back up the stock firmware first. Without a backup it is hard to return to the
original state:

```
esptool.py read_flash 0 0x400000 tc001-stock-backup.bin
```

## Branding

The logo and its generator live in [`branding/`](branding/BRAND.md).

## License

Not chosen yet.
