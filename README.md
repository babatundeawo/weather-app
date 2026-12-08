# Weather

Live conditions and a 5-day forecast for any city. Installable on Android and iOS.

**Live site:** https://babatundeawo.github.io/weather-app/

## Features
- City search with recent searches
- Current temperature, feels like, humidity, wind, condition
- 5-day forecast and the city's local time
- °C / °F toggle and "Use my location"
- Sky background that follows the weather and day or night
- Installable; the app shell works offline

## Tech
Plain HTML, CSS and JavaScript. Data from [Open-Meteo](https://open-meteo.com/) (no API key; free for non-commercial use). Hosted on GitHub Pages via GitHub Actions.

## Structure
- `index.html`, `style.css`, `script.js`: the app
- `sw.js`, `manifest.webmanifest`: offline and install support
- `assets/icon.svg`: app icon
- `.github/workflows/deploy.yml`: deploys on every push to `main`

## License
Add a license of your choice before sharing widely.
