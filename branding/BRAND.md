# Tessera brand

A *tessera* is a single tile of a mosaic. The logo is a "T" built from small
tiles in three shades, with one amber accent tile where the bar meets the stem.

## Logo

| File | Use |
| --- | --- |
| `logo.svg` | Docs, README, web UI header (tiles with grout) |
| `favicon.svg` | Browser tab icon, crisp at 16 px (no grout) |
| `wordmark-dark.svg` | 32×8 boot-screen wordmark on dark backgrounds |
| `wordmark-light.svg` | Same wordmark on light backgrounds |
| `tessera_logo.h` | Palette-indexed logo and boot frame for the firmware |

All files are generated from `generate.py`. To change the logo, edit `PATTERN`
or `PALETTE` there and run:

```
python branding/generate.py
```

## Pattern

`1`–`3` are tile shades, `a` is the accent, `.` is empty:

```
23231313
3131a121
...31...
...12...
...31...
...12...
...23...
...31...
```

## Palette ("cool")

| Role | Hex |
| --- | --- |
| Shade 1, teal | `#1D9E75` |
| Shade 2, blue | `#378ADD` |
| Shade 3, light teal | `#5DCAA5` |
| Accent, amber | `#EF9F27` |
| Wordmark text on dark | `#9FE1CB` |
| Wordmark text on light | `#085041` |

## On the device

The boot screen shows the mosaic T (8×8) followed by "ESSERA" in the 3×5 font.
Together they fill the 32×8 matrix exactly: 8 px T + 1 px gap + 23 px text.

The hex values are sRGB as seen on a screen. WS2812 LEDs render them brighter
and greener, so the firmware must apply gamma correction (and usually a lower
brightness) before showing them.
