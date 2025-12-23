# Pptr Helper

High-level Puppeteer helper with stealth mode, network monitoring, websocket observer, and human-like automation.

## Features

- Stealth + Adblocker
- Network request & response monitor
- WebSocket frame observer
- Human-like typing & clicking
- MutationObserver helper
- Auto-scroll & full page screenshot
- Console log capture
- Dialog handler
- ESM & CommonJS support

## Install

```bash
npm install pptr-helper
```

Make sure your `package.json` is in ESM mode:

```json
{
    "type": "module",
    "dependencies": {
        "puppeteer": "^24.34.0",
        "puppeteer-extra": "^3.3.6",
        "puppeteer-extra-plugin-stealth": "^2.11.2",
        "puppeteer-extra-plugin-adblocker": "^2.13.6"
    }
}
```

## Quick Usage

```javascript
import Pptr from './src/pptr.js'

const helper = new Pptr({
    headless: false,
    timeout: 60000
})

// Initialize browser
await helper.init()

// Navigate to URL
await helper.goto('https://example.com')

// Extract data
const data = await helper.extractData(() => {
    return {
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content
    }
})

console.log(data)

// Take screenshot
await helper.screenshot({ 
    path: 'screenshot.png', 
    fullPage: true 
})

// Clean up
await helper.close()
```

## Documentation

For detailed usage examples and API documentation, see [DOCUMENTATION.md](./DOCUMENTATION.md)

## Testing

```bash
npm test
```

## License

MIT

## Author

Refkinscallv <refkinscallv@gmail.com>
