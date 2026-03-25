# Lumeward Browser Signals

Chrome Manifest V3 extension for opt-in browsing metadata capture.

## What it captures

- URL
- page title
- hostname
- timestamp
- event type
- dwell time
- inferred topic tags

It does **not** capture article body text in v1.

## Local setup

1. Open `chrome://extensions`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select this `browser-extension/` folder
5. Open the popup and set the backend URL if needed
6. Enable capture only on the domains you want

## Auth and security

- For trusted-LAN mode, no auth token is required.
- For interactive mode, sign in to the web app first and generate an extension token from the dashboard.
- Paste that extension token into the popup.
- Use `https://` for internet-hosted backends. Plain `http://` is only acceptable for `localhost` / `127.0.0.1` development.
