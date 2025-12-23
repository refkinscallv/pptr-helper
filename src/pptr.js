import puppeteer from 'puppeteer-extra'
import StealthPlugin from 'puppeteer-extra-plugin-stealth'
import AdblockerPlugin from 'puppeteer-extra-plugin-adblocker'
import { EventEmitter } from 'events'

// Use plugins for better security and stealth
puppeteer.use(StealthPlugin())
puppeteer.use(AdblockerPlugin({ blockTrackers: true }))

/**
 * Pptr - Class helper to simplify the use of Puppeteer
 * with complete features and secure configuration
 */
class Pptr extends EventEmitter {
    constructor(options = {}) {
        super()
        
        this.browser = null
        this.page = null
        this.requests = []
        this.responses = []
        this.wsMessages = []
        
        // Secure default configuration
        this.config = {
            headless: options.headless ?? 'new',
            defaultViewport: options.viewport ?? {
                width: 1920,
                height: 1080
            },
            userAgent: options.userAgent ?? 
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            args: options.args ?? [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--disable-gpu',
                '--window-size=1920,1080',
                '--disable-blink-features=AutomationControlled',
                '--disable-features=IsolateOrigins,site-per-process',
                '--disable-web-security',
                '--disable-features=VizDisplayCompositor'
            ],
            ignoreHTTPSErrors: options.ignoreHTTPSErrors ?? true,
            timeout: options.timeout ?? 30000,
            ...options
        }
    }

    /**
     * Initialize browser and new page
     */
    async init() {
        try {
            this.browser = await puppeteer.launch({
                headless: this.config.headless,
                args: this.config.args,
                ignoreHTTPSErrors: this.config.ignoreHTTPSErrors,
                defaultViewport: this.config.defaultViewport
            })

            this.page = await this.browser.newPage()
            
            // Set user agent
            await this.page.setUserAgent(this.config.userAgent)
            
            // Set default timeout
            this.page.setDefaultTimeout(this.config.timeout)
            
            // Extra stealth - extra protection
            await this.page.evaluateOnNewDocument(() => {
                // Override webdriver
                Object.defineProperty(navigator, 'webdriver', {
                    get: () => false
                })
                
                // Override chrome property
                window.chrome = {
                    runtime: {}
                }
                
                // Override permissions
                const originalQuery = window.navigator.permissions.query
                window.navigator.permissions.query = (parameters) => (
                    parameters.name === 'notifications' 
                        ? Promise.resolve({ state: 'denied' })
                        : originalQuery(parameters)
                )
                
                // Override plugins
                Object.defineProperty(navigator, 'plugins', {
                    get: () => [1, 2, 3, 4, 5]
                })
                
                // Override languages
                Object.defineProperty(navigator, 'languages', {
                    get: () => ['en-US', 'en']
                })
            })

            // Set extra headers to look more natural
            await this.page.setExtraHTTPHeaders({
                'Accept-Language': 'en-US,en;q=0.9',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1'
            })

            this.emit('initialized', { browser: this.browser, page: this.page })
            return { browser: this.browser, page: this.page }
        } catch (err) {
            this.emit('error', err)
            throw err
        }
    }

    /**
     * Navigate to URL with retry mechanism
     */
    async goto(url, options = {}) {
        const maxRetries = options.retries ?? 3
        let attempt = 0
        
        while (attempt < maxRetries) {
            try {
                const response = await this.page.goto(url, {
                    waitUntil: options.waitUntil ?? 'networkidle2',
                    timeout: options.timeout ?? this.config.timeout
                })
                
                this.emit('navigation', { url, success: true })
                return response
            } catch (err) {
                attempt++
                if (attempt >= maxRetries) {
                    this.emit('error', { type: 'navigation', url, error: err })
                    throw err
                }
                await this.wait(1000 * attempt)
            }
        }
    }

    /**
     * Monitor all network requests
     */
    monitorRequests(filter = null) {
        this.requests = []
        
        this.page.on('request', (req) => {
            const data = {
                url: req.url(),
                method: req.method(),
                headers: req.headers(),
                postData: req.postData(),
                timestamp: Date.now()
            }
            
            if (!filter || filter(data)) {
                this.requests.push(data)
                this.emit('request', data)
            }
        })
        
        return this
    }

    /**
     * Monitor all network responses
     */
    monitorResponses(filter = null) {
        this.responses = []
        
        this.page.on('response', async (res) => {
            try {
                const data = {
                    url: res.url(),
                    status: res.status(),
                    headers: res.headers(),
                    body: null,
                    timestamp: Date.now()
                }
                
                // Get the body if it is not an image/video
                const contentType = res.headers()['content-type'] || ''
                if (!contentType.includes('image') && !contentType.includes('video')) {
                    try {
                        data.body = await res.text()
                    } catch (e) {
                        data.body = null
                    }
                }
                
                if (!filter || filter(data)) {
                    this.responses.push(data)
                    this.emit('response', data)
                }
            } catch (err) {
                this.emit('error', { type: 'response-monitor', error: err })
            }
        })
        
        return this
    }

    /**
     * Intercept and modify requests
     */
    async interceptRequests(handler) {
        await this.page.setRequestInterception(true)
        
        this.page.on('request', async (req) => {
            try {
                const shouldModify = await handler(req)
                if (shouldModify === false) {
                    req.abort()
                } else if (typeof shouldModify === 'object') {
                    req.continue(shouldModify)
                } else {
                    req.continue()
                }
            } catch (err) {
                req.continue()
                this.emit('error', { type: 'intercept', error: err })
            }
        })
        
        return this
    }

    /**
     * Monitor WebSocket messages
     */
    async monitorWebSocket() {
        this.wsMessages = []
        
        const client = await this.page.target().createCDPSession()
        await client.send('Network.enable')
        
        client.on('Network.webSocketFrameReceived', ({ requestId, timestamp, response }) => {
            const msg = {
                type: 'received',
                requestId,
                timestamp,
                data: response.payloadData
            }
            this.wsMessages.push(msg)
            this.emit('websocket', msg)
        })
        
        client.on('Network.webSocketFrameSent', ({ requestId, timestamp, response }) => {
            const msg = {
                type: 'sent',
                requestId,
                timestamp,
                data: response.payloadData
            }
            this.wsMessages.push(msg)
            this.emit('websocket', msg)
        })
        
        return this
    }

    /**
     * Wait for the element to appear with a custom condition
     */
    async waitForElement(selector, options = {}) {
        try {
            await this.page.waitForSelector(selector, {
                timeout: options.timeout ?? this.config.timeout,
                visible: options.visible ?? true
            })
            
            if (options.condition) {
                await this.page.waitForFunction(
                    (sel, cond) => {
                        const el = document.querySelector(sel)
                        return el && cond(el)
                    },
                    { timeout: options.timeout ?? this.config.timeout },
                    selector,
                    options.condition
                )
            }
            
            return await this.page.$(selector)
        } catch (err) {
            this.emit('error', { type: 'wait-element', selector, error: err })
            throw err
        }
    }

    /**
     * Observer element with MutationObserver
     */
    async observeElement(selector, callback, options = {}) {
        return await this.page.evaluate((sel, opts) => {
            const target = document.querySelector(sel)
            if (!target) return false
            
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    window.__puppeteerObserverCallback = mutation
                })
            })
            
            observer.observe(target, {
                attributes: opts.attributes ?? true,
                childList: opts.childList ?? true,
                subtree: opts.subtree ?? true,
                characterData: opts.characterData ?? true
            })
            
            window.__puppeteerObserver = observer
            return true
        }, selector, options)
    }

    /**
     * Screenshot with auto-scroll for full page
     */
    async screenshot(options = {}) {
        try {
            if (options.fullPage) {
                await this.autoScroll()
            }
            
            const screenshot = await this.page.screenshot({
                path: options.path,
                fullPage: options.fullPage ?? false,
                type: options.type ?? 'png',
                quality: options.quality
            })
            
            return screenshot
        } catch (err) {
            this.emit('error', { type: 'screenshot', error: err })
            throw err
        }
    }

    /**
     * Auto scroll down the page
     */
    async autoScroll(options = {}) {
        await this.page.evaluate(async (opts) => {
            await new Promise((resolve) => {
                let totalHeight = 0
                const distance = opts.distance || 100
                const delay = opts.delay || 100
                
                const timer = setInterval(() => {
                    const scrollHeight = document.body.scrollHeight
                    window.scrollBy(0, distance)
                    totalHeight += distance
                    
                    if (totalHeight >= scrollHeight) {
                        clearInterval(timer)
                        resolve()
                    }
                }, delay)
            })
        }, options)
    }

    /**
     * Type with a delay like a human being
     */
    async humanType(selector, text, options = {}) {
        await this.page.click(selector)
        await this.page.type(selector, text, {
            delay: options.delay ?? this.randomDelay(50, 150)
        })
    }

    /**
     * Click with random delay
     */
    async humanClick(selector, options = {}) {
        await this.wait(this.randomDelay(100, 300))
        await this.page.click(selector, options)
        await this.wait(this.randomDelay(100, 300))
    }

    /**
     * Generate random delay
     */
    randomDelay(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min
    }

    /**
     * Wait helper
     */
    async wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms))
    }

    /**
     * Extract data from page
     */
    async extractData(extractor) {
        try {
            return await this.page.evaluate(extractor)
        } catch (err) {
            this.emit('error', { type: 'extract', error: err })
            throw err
        }
    }

    /**
     * Inject script to page
     */
    async injectScript(scriptPath) {
        try {
            await this.page.addScriptTag({ path: scriptPath })
        } catch (err) {
            this.emit('error', { type: 'inject-script', error: err })
            throw err
        }
    }

    /**
     * Get cookies
     */
    async getCookies(urls = []) {
        return await this.page.cookies(...urls)
    }

    /**
     * Set cookies
     */
    async setCookies(cookies) {
        await this.page.setCookie(...cookies)
    }

    /**
     * Clear cookies
     */
    async clearCookies() {
        const cookies = await this.page.cookies()
        await this.page.deleteCookie(...cookies)
    }

    /**
     * Get logs from console browser
     */
    enableConsoleLogs() {
        this.page.on('console', (msg) => {
            this.emit('console', {
                type: msg.type(),
                text: msg.text(),
                location: msg.location()
            })
        })
        
        return this
    }

    /**
     * Handle dialog (alert, confirm, prompt)
     */
    handleDialogs(handler) {
        this.page.on('dialog', async (dialog) => {
            const shouldAccept = await handler(dialog)
            if (shouldAccept) {
                await dialog.accept()
            } else {
                await dialog.dismiss()
            }
        })
        
        return this
    }

    /**
     * Get performance metrics
     */
    async getMetrics() {
        return await this.page.metrics()
    }

    /**
     * Close page
     */
    async closePage() {
        if (this.page) {
            await this.page.close()
            this.page = null
        }
    }

    /**
     * Close browser
     */
    async close() {
        try {
            if (this.page) await this.page.close()
            if (this.browser) await this.browser.close()
            
            this.browser = null
            this.page = null
            this.emit('closed')
        } catch (err) {
            this.emit('error', { type: 'close', error: err })
            throw err
        }
    }

    /**
     * Get stored requests
     */
    getRequests(filter = null) {
        return filter ? this.requests.filter(filter) : this.requests
    }

    /**
     * Get stored responses
     */
    getResponses(filter = null) {
        return filter ? this.responses.filter(filter) : this.responses
    }

    /**
     * Get stored WebSocket messages
     */
    getWebSocketMessages(filter = null) {
        return filter ? this.wsMessages.filter(filter) : this.wsMessages
    }

    /**
     * Clear stored data
     */
    clearStoredData() {
        this.requests = []
        this.responses = []
        this.wsMessages = []
    }
}

export default Pptr
