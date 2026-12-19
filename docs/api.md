# Tessera device API

The clock serves its web interface and this API on port 80. The web interface
(`webui/`) and the Android app both use it, so it is the contract between the
firmware and every client.

- Base URL: `http://tessera.local` (mDNS) or the clock's IP address
- Request and response bodies are JSON
- No authentication in the first version; the API is meant for the local network

## State

### `GET /api/state`

Everything a dashboard needs in one call.

```json
{
  "name": "Tessera",
  "version": "0.1.0",
  "app": "clock",
  "time": "2026-12-19T14:29:05+01:00",
  "sensors": { "temperature": 21.4, "humidity": 48, "lux": 120 },
  "battery": { "percent": 87, "charging": false },
  "wifi": { "ssid": "Home", "rssi": -58, "ip": "192.168.1.42" },
  "system": { "uptime": 86400, "freeHeap": 154000 },
  "timer": { "mode": "pomodoro", "phase": "focus", "remaining": 1312, "total": 1500 },
  "weather": { "temperature": 3, "code": 3, "icon": "cloud", "source": "Open-Meteo" },
  "currency": { "pair": "EUR/HUF", "value": 392.4, "source": "Frankfurter (ECB)" },
  "nextEvent": { "title": "Team meeting", "start": "2026-12-19T16:00:00+01:00" },
  "mqtt": { "connected": true }
}
```

`app` is the id of what is on screen: an app id, `custom:{id}`, `notification`,
`timer` or `alarm`. `timer` is `null` when no timer runs.

## Settings

### `GET /api/settings`

```json
{
  "name": "Tessera",
  "brightness": 60,
  "autoBrightness": true,
  "night": { "enabled": true, "from": "22:00", "to": "07:00", "brightness": 8 },
  "timeFormat": "24h",
  "timezone": "Europe/Budapest",
  "ntpServer": "pool.ntp.org",
  "sound": true,
  "sounds": { "notification": "chime", "timer": "ping", "alarm": "rise" },
  "alarm": { "enabled": true, "time": "07:00", "sunrise": 15, "days": "weekdays" },
  "weather": { "location": "Budapest", "latitude": 47.5, "longitude": 19.04 },
  "calendar": { "url": "https://calendar.example.com/basic.ics" },
  "currency": { "base": "EUR", "quote": "HUF" },
  "mqtt": { "enabled": true, "host": "homeassistant.local", "port": 1883, "user": "tessera", "discovery": true, "topic": "tessera" }
}
```

- `sounds` picks a melody per event: `none`, `chime`, `ping`, `tessera`,
  `rise`, `alarm`. `sound: false` silences them all.
- `alarm.sunrise` is how many minutes before `alarm.time` the screen starts to
  brighten (0 turns the sunrise off). `days` is `every day`, `weekdays` or
  `weekends`.
- The MQTT password is write-only: send `mqtt.password` in a `PATCH`, it is
  never returned.

### `PATCH /api/settings`

Send only the fields that change, nested objects included. Returns the full
settings object.

## Apps

### `GET /api/apps`

The rotation, in display order.

```json
[
  { "id": "clock", "name": "Clock", "enabled": true, "duration": 10 },
  { "id": "date", "name": "Date", "enabled": true, "duration": 5 },
  { "id": "temperature", "name": "Temperature", "enabled": true, "duration": 5 },
  { "id": "humidity", "name": "Humidity", "enabled": false, "duration": 5 }
]
```

### `PUT /api/apps`

Replace the whole list to change order, `enabled` or `duration` (seconds).

### `POST /api/apps/{id}/show`

Jump to an app now.

## Notifications

### `POST /api/notify`

Show a message on top of the rotation.

```json
{
  "text": "Washing machine done",
  "icon": "bell",
  "color": "#EF9F27",
  "duration": 10,
  "sound": true
}
```

Only `text` is required. `icon` is `none`, a built-in icon (`bell`, `heart`,
`mail`, `home`, `message`, `sun`, `star`, `calendar`) or the name of an icon
saved with `PUT /api/icons/{name}`. Text may contain Hungarian accented
letters; the clock draws them.

## Custom apps

Other systems can put their own apps into the rotation.

| Endpoint | Body | Effect |
| --- | --- | --- |
| `GET /api/custom` | | List custom apps |
| `POST /api/custom/{id}` | `{"text": "3.2 kW", "icon": "sun", "color": "#EF9F27", "duration": 6}` | Add or replace the app `{id}` |
| `DELETE /api/custom/{id}` | | Remove it |

`id` is 1 to 20 characters: lowercase letters, numbers, `-` and `_`. Custom
apps show after the built-in ones and stay until removed or the clock restarts.

## Icons

| Endpoint | Body | Effect |
| --- | --- | --- |
| `GET /api/icons` | | Names of built-in and saved icons |
| `PUT /api/icons/{name}` | `{"pixels": ["#E4F1EC", null, ...]}` | Save an 8×8 icon: 64 colours row by row, `null` for off |
| `DELETE /api/icons/{name}` | | Delete a saved icon |

## Timer and Pomodoro

| Endpoint | Body | Effect |
| --- | --- | --- |
| `POST /api/timer` | `{"mode": "timer", "seconds": 300}` | Start a countdown |
| `POST /api/timer` | `{"mode": "pomodoro", "focus": 25, "break": 5}` | Start Pomodoro, minutes per phase |
| `DELETE /api/timer` | | Stop it |

While a timer runs it replaces the rotation. When it ends the clock plays the
`sounds.timer` melody; Pomodoro then switches between focus and break until
stopped. The middle button stops a running timer.

## Alarm

The alarm is configured through `alarm` in the settings.
`POST /api/alarm/test` runs the sunrise and the alarm right away; any button
stops it.

## Control

| Endpoint | Body | Effect |
| --- | --- | --- |
| `POST /api/button` | `{"button": "left" \| "middle" \| "right"}` | Same as pressing a button on the clock |
| `POST /api/restart` | | Restart the clock |
| `POST /api/update` | firmware `.bin` as `multipart/form-data` | Over-the-air update, then restart |

## Live screen

### `GET /ws` (WebSocket)

The clock pushes what is on the matrix so clients can mirror it:

```json
{ "type": "frame", "data": "<base64, 768 bytes>" }
```

`data` is 256 RGB triplets, row by row from the top-left pixel. The clock also
sends `{ "type": "state", ... }` with the same shape as `GET /api/state`
whenever something changes.

## Home Assistant

With `mqtt.enabled` and `mqtt.discovery` on, the clock publishes MQTT discovery
messages under `homeassistant/` and shows up as one device with:

- `light.tessera`: matrix on/off and brightness
- `sensor.tessera_temperature`, `_humidity`, `_illuminance`, `_battery`
- `button.tessera_next_app`, `button.tessera_previous_app`
- `switch.tessera_alarm`, `select.tessera_app`
- `notify.tessera`, which takes the same body as `POST /api/notify`

## Wi-Fi setup

On first boot, or when it can't join a network, the clock opens an access point
called `Tessera-XXXX` with a captive portal.

| Endpoint | Effect |
| --- | --- |
| `GET /api/wifi/scan` | Nearby networks: `[{"ssid": "Home", "rssi": -58, "secure": true}]` |
| `POST /api/wifi` | `{"ssid": "...", "password": "..."}`, then the clock restarts and joins |
