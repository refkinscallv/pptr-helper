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

## Usage

### ESM (ES Modules)
```javascript
import Pptr from 'pptr-helper';

const scraper = new Pptr({
  headless: 'new',
  timeout: 30000
});

await scraper.init();
await scraper.goto('https://example.com');

// Monitor network requests
scraper.monitorRequests();

// Human-like typing
await scraper.humanType('#search', 'Hello World');

await scraper.close();
```

### CommonJS
```javascript
const Pptr = require('pptr-helper');

(async () => {
  const scraper = new Pptr();
  await scraper.init();
  await scraper.goto('https://example.com');
  await scraper.close();
})();
```

## API Documentation

### Constructor Options

- `headless`: Browser headless mode (default: 'new')
- `viewport`: Browser viewport size
- `userAgent`: Custom user agent
- `timeout`: Default timeout in milliseconds

### Methods

- `init()`: Initialize browser and page
- `goto(url, options)`: Navigate to URL
- `monitorRequests(filter)`: Monitor network requests
- `monitorResponses(filter)`: Monitor network responses
- `humanType(selector, text, options)`: Type like a human
- `humanClick(selector, options)`: Click with random delay
- `screenshot(options)`: Take screenshot
- `extractData(extractor)`: Extract data from page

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
