# Pptr Usage Guide

## Installation

```bash
npm install puppeteer-extra puppeteer-extra-plugin-stealth puppeteer-extra-plugin-adblocker puppeteer
```

Ensure `package.json` is in ESM mode:
```json
{
    "type": "module",
    "dependencies": {
        "puppeteer": "^21.0.0",
        "puppeteer-extra": "^3.3.6",
        "puppeteer-extra-plugin-stealth": "^2.11.2",
        "puppeteer-extra-plugin-adblocker": "^2.13.1"
    }
}
```

## Usage Examples

### 1. Basic Usage - Simple Scraping

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr({
    headless: false,
    timeout: 60000
})

await helper.init()
await helper.goto('https://example.com')

// Extract data
const data = await helper.extractData(() => {
    return {
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content
    }
})

console.log(data)

// Screenshot
await helper.screenshot({ 
    path: 'screenshot.png', 
    fullPage: true 
})

await helper.close()
```

### 2. Monitor Network Requests and Responses

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()

// Monitor only POST requests
helper.monitorRequests((req) => req.method === 'POST')

// Monitor only successful responses
helper.monitorResponses((res) => res.status === 200)

// Event listeners
helper.on('request', (data) => {
    console.log('Request:', data.url, data.method)
})

helper.on('response', (data) => {
    console.log('Response:', data.url, data.status)
    if (data.body) {
        console.log('Body:', data.body)
    }
})

await helper.goto('https://api-example.com')

// View all recorded requests
const allRequests = helper.getRequests()
console.log('Total requests:', allRequests.length)

// Filter specific requests
const apiRequests = helper.getRequests((req) => 
    req.url.includes('/api/')
)
console.log('API requests:', apiRequests)

await helper.close()
```

### 3. WebSocket Monitoring

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()

// Monitor WebSocket messages
await helper.monitorWebSocket()

helper.on('websocket', (msg) => {
    console.log(`WebSocket [${msg.type}]:`, msg.data)
})

await helper.goto('https://websocket-example.com')
await helper.wait(5000)

// View all WebSocket messages
const wsMessages = helper.getWebSocketMessages()
console.log('Total WS messages:', wsMessages.length)

await helper.close()
```

### 4. Element Observer with MutationObserver

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()
await helper.goto('https://dynamic-content.com')

// Observe element changes
await helper.observeElement('#dynamic-content', null, {
    childList: true,
    subtree: true,
    attributes: true,
    characterData: true
})

// Wait for specific element with custom condition
await helper.waitForElement('.product-item', {
    timeout: 10000,
    visible: true,
    condition: (el) => el.textContent.includes('Available')
})

console.log('Element found!')

await helper.close()
```

### 5. Human-like Interaction

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr({ headless: false })
await helper.init()
await helper.goto('https://login-example.com')

// Type like a human (random delay)
await helper.humanType('#username', 'myusername')
await helper.humanType('#password', 'mypassword')

// Click with delay
await helper.humanClick('#login-button')

// Wait for redirect
await helper.wait(2000)

console.log('Login successful!')

await helper.close()
```

### 6. Intercept and Modify Requests

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()

// Intercept requests
await helper.interceptRequests((req) => {
    const url = req.url()
    
    // Block images and fonts to speed up
    if (url.endsWith('.jpg') || url.endsWith('.png') || url.endsWith('.woff')) {
        return false
    }
    
    // Modify headers
    if (url.includes('/api/')) {
        return {
            headers: {
                ...req.headers(),
                'Authorization': 'Bearer YOUR_TOKEN'
            }
        }
    }
    
    // Continue normally
    return true
})

await helper.goto('https://example.com')

await helper.close()
```

### 7. Cookie Management

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()

// Set cookies before navigation
await helper.setCookies([
    {
        name: 'session_id',
        value: 'abc123',
        domain: '.example.com',
        path: '/',
        httpOnly: true,
        secure: true
    }
])

await helper.goto('https://example.com')

// Get cookies
const cookies = await helper.getCookies()
console.log('Cookies:', cookies)

// Clear cookies
await helper.clearCookies()

await helper.close()
```

### 8. Console Logs and Dialog Handling

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()

// Monitor console logs from browser
helper.enableConsoleLogs()

helper.on('console', (msg) => {
    console.log(`[Browser ${msg.type}]:`, msg.text)
})

// Handle alerts, confirms, prompts
helper.handleDialogs(async (dialog) => {
    console.log('Dialog:', dialog.message())
    
    // Auto accept all dialogs
    return true
    
    // Or conditional:
    // return dialog.type() === 'confirm'
})

await helper.goto('https://example.com')

await helper.close()
```

### 9. Auto Scroll and Full Page Screenshot

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()
await helper.goto('https://long-page.com')

// Auto scroll down with custom options
await helper.autoScroll({
    distance: 200,
    delay: 150
})

// Screenshot full page
await helper.screenshot({
    path: 'fullpage.png',
    fullPage: true,
    type: 'png'
})

await helper.close()
```

### 10. Performance Metrics

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()
await helper.goto('https://example.com')

// Get performance metrics
const metrics = await helper.getMetrics()

console.log('Performance Metrics:')
console.log('- Timestamp:', metrics.Timestamp)
console.log('- Documents:', metrics.Documents)
console.log('- Frames:', metrics.Frames)
console.log('- JSEventListeners:', metrics.JSEventListeners)
console.log('- Nodes:', metrics.Nodes)
console.log('- LayoutCount:', metrics.LayoutCount)
console.log('- RecalcStyleCount:', metrics.RecalcStyleCount)
console.log('- LayoutDuration:', metrics.LayoutDuration)
console.log('- RecalcStyleDuration:', metrics.RecalcStyleDuration)
console.log('- ScriptDuration:', metrics.ScriptDuration)
console.log('- TaskDuration:', metrics.TaskDuration)
console.log('- JSHeapUsedSize:', metrics.JSHeapUsedSize)
console.log('- JSHeapTotalSize:', metrics.JSHeapTotalSize)

await helper.close()
```

### 11. Complex Scraping with Multiple Features

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr({
    headless: 'new',
    timeout: 60000
})

await helper.init()

// Setup monitoring
helper
    .monitorRequests((req) => req.url.includes('/api/'))
    .monitorResponses((res) => res.status === 200)
    .enableConsoleLogs()

// Event handlers
helper.on('request', (data) => {
    console.log('API Request:', data.url)
})

helper.on('response', async (data) => {
    if (data.url.includes('/api/products')) {
        console.log('Products API Response:', data.body)
    }
})

helper.on('console', (msg) => {
    if (msg.type === 'error') {
        console.error('Browser Error:', msg.text)
    }
})

// Navigate with retry
await helper.goto('https://e-commerce.com', {
    retries: 5,
    waitUntil: 'networkidle0'
})

// Wait for products to load
await helper.waitForElement('.product-list', {
    timeout: 15000,
    visible: true
})

// Auto scroll to load lazy images
await helper.autoScroll()

// Extract products
const products = await helper.extractData(() => {
    return Array.from(document.querySelectorAll('.product-item')).map(item => ({
        name: item.querySelector('.product-name')?.textContent.trim(),
        price: item.querySelector('.product-price')?.textContent.trim(),
        image: item.querySelector('img')?.src
    }))
})

console.log('Total products:', products.length)
console.log('Products:', products)

// Get API responses
const apiResponses = helper.getResponses((res) => 
    res.url.includes('/api/')
)
console.log('Total API calls:', apiResponses.length)

await helper.close()
```

### 12. Event-Driven Architecture

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()

// Listen to all events
helper.on('initialized', ({ browser, page }) => {
    console.log('Browser initialized')
})

helper.on('navigation', ({ url, success }) => {
    console.log(`Navigated to: ${url}`)
})

helper.on('request', (data) => {
    console.log('Request:', data.method, data.url)
})

helper.on('response', (data) => {
    console.log('Response:', data.status, data.url)
})

helper.on('websocket', (msg) => {
    console.log(`WebSocket [${msg.type}]:`, msg.data)
})

helper.on('console', (msg) => {
    console.log(`[Browser]:`, msg.text)
})

helper.on('error', (err) => {
    console.error('Error:', err)
})

helper.on('closed', () => {
    console.log('Browser closed')
})

// Start scraping
await helper.init()
await helper.goto('https://example.com')
await helper.close()
```

### 13. Inject Custom Scripts

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()
await helper.goto('https://example.com')

// Inject external script
await helper.injectScript('./custom-script.js')

// Or inject inline
await helper.page.addScriptTag({
    content: `
        window.customFunction = () => {
            console.log('Custom function injected!')
        }
    `
})

// Execute injected function
await helper.extractData(() => {
    window.customFunction()
    return { success: true }
})

await helper.close()
```

### 14. Multiple Pages Management

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()
await helper.init()

// Page 1
await helper.goto('https://page1.com')
const data1 = await helper.extractData(() => document.title)

// Close current page
await helper.closePage()

// Create new page
helper.page = await helper.browser.newPage()
await helper.page.setUserAgent(helper.config.userAgent)

// Page 2
await helper.goto('https://page2.com')
const data2 = await helper.extractData(() => document.title)

console.log('Page 1:', data1)
console.log('Page 2:', data2)

await helper.close()
```

### 15. Error Handling and Cleanup

```javascript
import Pptr from './Pptr.js'

const helper = new Pptr()

try {
    await helper.init()
    
    // Error handling with event
    helper.on('error', (err) => {
        console.error('Helper Error:', err)
    })
    
    await helper.goto('https://example.com', {
        retries: 3,
        timeout: 30000
    })
    
    // Your scraping logic here
    
} catch (error) {
    console.error('Fatal Error:', error)
} finally {
    // Always cleanup
    await helper.close()
    console.log('Cleanup completed')
}
```

## Tips and Best Practices

### 1. Use Headless for Production
```javascript
const helper = new Pptr({
    headless: 'new'
})
```

### 2. Set Timeout According to Needs
```javascript
const helper = new Pptr({
    timeout: 60000
})
```

### 3. Clear Stored Data Periodically
```javascript
if (helper.getRequests().length > 100) {
    helper.clearStoredData()
}
```

### 4. Use Filter for Monitoring
```javascript
helper.monitorRequests((req) => 
    req.url.includes('/api/') && req.method === 'POST'
)
```

### 5. Always Cleanup
```javascript
try {
    await helper.init()
    // Your code
} finally {
    await helper.close()
}
```

## Custom Configuration

```javascript
const helper = new Pptr({
    headless: 'new',
    viewport: {
        width: 1366,
        height: 768
    },
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)...',
    args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process'
    ],
    ignoreHTTPSErrors: true,
    timeout: 30000
})
```

## Available Events

| Event | Description | Data |
|-------|-------------|------|
| `initialized` | Browser successfully initialized | `{ browser, page }` |
| `navigation` | Successfully navigated to URL | `{ url, success }` |
| `request` | Network request detected | `{ url, method, headers, postData, timestamp }` |
| `response` | Network response detected | `{ url, status, headers, body, timestamp }` |
| `websocket` | WebSocket message | `{ type, requestId, timestamp, data }` |
| `console` | Console log from browser | `{ type, text, location }` |
| `error` | Error occurred | `{ type, error, ... }` |
| `closed` | Browser closed | - |

## API Reference

### Constructor Options

- `headless`: Browser headless mode ('new', true, false)
- `viewport`: Viewport size ({ width, height })
- `userAgent`: Custom user agent string
- `args`: Browser launch arguments
- `ignoreHTTPSErrors`: Ignore HTTPS errors (boolean)
- `timeout`: Default timeout in milliseconds

### Methods

#### `init()`
Initialize browser and create new page.

#### `goto(url, options)`
Navigate to URL with retry mechanism.
- `retries`: Number of retry attempts
- `waitUntil`: Navigation wait condition
- `timeout`: Navigation timeout

#### `monitorRequests(filter)`
Monitor network requests with optional filter.

#### `monitorResponses(filter)`
Monitor network responses with optional filter.

#### `interceptRequests(handler)`
Intercept and modify requests.

#### `monitorWebSocket()`
Monitor WebSocket messages.

#### `waitForElement(selector, options)`
Wait for element to appear with custom condition.

#### `observeElement(selector, callback, options)`
Observe element mutations with MutationObserver.

#### `screenshot(options)`
Take screenshot with optional auto-scroll.

#### `autoScroll(options)`
Auto scroll down the page.

#### `humanType(selector, text, options)`
Type with human-like delay.

#### `humanClick(selector, options)`
Click with random delay.

#### `extractData(extractor)`
Extract data from page using custom function.

#### `injectScript(scriptPath)`
Inject external script to page.

#### `getCookies(urls)`
Get cookies for specified URLs.

#### `setCookies(cookies)`
Set cookies.

#### `clearCookies()`
Clear all cookies.

#### `enableConsoleLogs()`
Enable console log monitoring.

#### `handleDialogs(handler)`
Handle browser dialogs (alert, confirm, prompt).

#### `getMetrics()`
Get performance metrics.

#### `closePage()`
Close current page.

#### `close()`
Close browser and cleanup.

#### `getRequests(filter)`
Get stored requests with optional filter.

#### `getResponses(filter)`
Get stored responses with optional filter.

#### `getWebSocketMessages(filter)`
Get stored WebSocket messages with optional filter.

#### `clearStoredData()`
Clear all stored monitoring data.

#### `wait(ms)`
Wait for specified milliseconds.

#### `randomDelay(min, max)`
Generate random delay between min and max.
