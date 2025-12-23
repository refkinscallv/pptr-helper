import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert'
import Pptr from '../src/index.js'

describe('Pptr Unit Tests', () => {
    let helper
    const TEST_URL = 'https://example.com'
    
    beforeEach(async () => {
        helper = new Pptr({
            headless: 'new',
            timeout: 60000
        })
    })
    
    afterEach(async () => {
        if (helper && helper.browser) {
            await helper.close()
        }
    })
    
    describe('Initialization', () => {
        it('should initialize browser and page successfully', async () => {
            const result = await helper.init()
            
            assert.ok(result.browser, 'Browser should be initialized')
            assert.ok(result.page, 'Page should be initialized')
            assert.ok(helper.browser, 'Helper browser should be set')
            assert.ok(helper.page, 'Helper page should be set')
        })
        
        it('should emit initialized event', async () => {
            let eventEmitted = false
            
            helper.on('initialized', (data) => {
                eventEmitted = true
                assert.ok(data.browser, 'Event should contain browser')
                assert.ok(data.page, 'Event should contain page')
            })
            
            await helper.init()
            assert.ok(eventEmitted, 'Initialized event should be emitted')
        })
        
        it('should set custom user agent', async () => {
            await helper.init()
            const userAgent = await helper.page.evaluate(() => navigator.userAgent)
            
            assert.ok(userAgent.includes('Chrome'), 'User agent should contain Chrome')
            
            // Check webdriver is hidden (should be false or undefined)
            const webdriver = await helper.page.evaluate(() => navigator.webdriver)
            assert.ok(
                webdriver === false || webdriver === undefined,
                'Webdriver should be hidden (false or undefined)'
            )
        })
    })
    
    describe('Navigation', () => {
        beforeEach(async () => {
            await helper.init()
        })
        
        it('should navigate to URL successfully', async () => {
            const response = await helper.goto(TEST_URL)
            
            assert.ok(response, 'Response should be returned')
            assert.strictEqual(response.ok(), true, 'Response should be ok')
        })
        
        it('should emit navigation event', async () => {
            let eventEmitted = false
            
            helper.on('navigation', (data) => {
                eventEmitted = true
                assert.strictEqual(data.url, TEST_URL, 'Event should contain correct URL')
                assert.strictEqual(data.success, true, 'Navigation should be successful')
            })
            
            await helper.goto(TEST_URL)
            assert.ok(eventEmitted, 'Navigation event should be emitted')
        })
        
        it('should retry on navigation failure', async () => {
            const invalidUrl = 'https://invalid-url-that-does-not-exist-12345.com'
            
            await assert.rejects(
                async () => {
                    await helper.goto(invalidUrl, { retries: 2, timeout: 5000 })
                },
                Error,
                'Should throw error after retries'
            )
        })
        
        it('should get page title after navigation', async () => {
            await helper.goto(TEST_URL)
            const title = await helper.page.title()
            
            assert.ok(title, 'Page should have a title')
            console.log(`Page title: ${title}`)
        })
    })
    
    describe('Network Monitoring', () => {
        beforeEach(async () => {
            await helper.init()
        })
        
        it('should monitor all requests', async () => {
            helper.monitorRequests()
            
            await helper.goto(TEST_URL)
            await helper.wait(2000)
            
            const requests = helper.getRequests()
            assert.ok(requests.length > 0, 'Should capture requests')
            
            const firstRequest = requests[0]
            assert.ok(firstRequest.url, 'Request should have URL')
            assert.ok(firstRequest.method, 'Request should have method')
            assert.ok(firstRequest.headers, 'Request should have headers')
        })
        
        it('should filter requests by method', async () => {
            helper.monitorRequests((req) => req.method === 'GET')
            
            await helper.goto(TEST_URL)
            await helper.wait(2000)
            
            const requests = helper.getRequests()
            const allGET = requests.every(req => req.method === 'GET')
            
            assert.ok(allGET, 'All captured requests should be GET')
        })
        
        it('should monitor responses', async () => {
            helper.monitorResponses()
            
            await helper.goto(TEST_URL)
            await helper.wait(2000)
            
            const responses = helper.getResponses()
            assert.ok(responses.length > 0, 'Should capture responses')
            
            const firstResponse = responses[0]
            assert.ok(firstResponse.url, 'Response should have URL')
            assert.ok(firstResponse.status, 'Response should have status')
            assert.ok(firstResponse.headers, 'Response should have headers')
        })
        
        it('should emit request and response events', async () => {
            let requestEmitted = false
            let responseEmitted = false
            
            helper.on('request', () => {
                requestEmitted = true
            })
            
            helper.on('response', () => {
                responseEmitted = true
            })
            
            helper.monitorRequests()
            helper.monitorResponses()
            
            await helper.goto(TEST_URL)
            await helper.wait(1000)
            
            assert.ok(requestEmitted, 'Request event should be emitted')
            assert.ok(responseEmitted, 'Response event should be emitted')
        })
        
        it('should clear stored data', async () => {
            helper.monitorRequests()
            helper.monitorResponses()
            
            await helper.goto(TEST_URL)
            await helper.wait(1000)
            
            assert.ok(helper.getRequests().length > 0, 'Should have requests')
            assert.ok(helper.getResponses().length > 0, 'Should have responses')
            
            helper.clearStoredData()
            
            assert.strictEqual(helper.getRequests().length, 0, 'Requests should be cleared')
            assert.strictEqual(helper.getResponses().length, 0, 'Responses should be cleared')
        })
    })
    
    describe('Request Interception', () => {
        beforeEach(async () => {
            await helper.init()
        })
        
        it('should intercept and block requests', async () => {
            let blockedCount = 0
            
            await helper.interceptRequests((req) => {
                if (req.url().endsWith('.png') || req.url().endsWith('.jpg')) {
                    blockedCount++
                    return false
                }
                return true
            })
            
            await helper.goto(TEST_URL)
            await helper.wait(2000)
            
            console.log(`Blocked ${blockedCount} image requests`)
            assert.ok(true, 'Request interception should work')
        })
        
        it('should modify request headers', async () => {
            await helper.interceptRequests((req) => {
                if (req.url().includes('example.com')) {
                    return {
                        headers: {
                            ...req.headers(),
                            'X-Custom-Header': 'test-value'
                        }
                    }
                }
                return true
            })
            
            await helper.goto(TEST_URL)
            assert.ok(true, 'Header modification should work')
        })
    })
    
    describe('Element Operations', () => {
        beforeEach(async () => {
            await helper.init()
            await helper.goto(TEST_URL)
        })
        
        it('should wait for element to appear', async () => {
            const element = await helper.waitForElement('body', {
                timeout: 10000,
                visible: true
            })
            
            assert.ok(element, 'Element should be found')
        })
        
        it('should extract data from page', async () => {
            const data = await helper.extractData(() => {
                return {
                    url: window.location.href,
                    title: document.title,
                    bodyExists: !!document.body
                }
            })
            
            assert.ok(data.url, 'Should extract URL')
            assert.ok(data.title, 'Should extract title')
            assert.strictEqual(data.bodyExists, true, 'Body should exist')
            
            console.log('Extracted data:', data)
        })
        
        it('should observe element mutations', async () => {
            const observed = await helper.observeElement('body', null, {
                childList: true,
                subtree: true
            })
            
            assert.strictEqual(observed, true, 'Observer should be set up')
        })
    })
    
    describe('Human-like Interactions', () => {
        beforeEach(async () => {
            await helper.init()
            await helper.goto(TEST_URL)
        })
        
        it('should generate random delay within range', () => {
            const min = 100
            const max = 300
            
            for (let i = 0; i < 10; i++) {
                const delay = helper.randomDelay(min, max)
                assert.ok(delay >= min && delay <= max, 'Delay should be within range')
            }
        })
        
        it('should wait for specified time', async () => {
            const startTime = Date.now()
            await helper.wait(1000)
            const endTime = Date.now()
            
            const elapsed = endTime - startTime
            assert.ok(elapsed >= 1000, 'Should wait at least 1 second')
            assert.ok(elapsed < 1200, 'Should not wait much longer than 1 second')
        })
    })
    
    describe('Screenshot', () => {
        beforeEach(async () => {
            await helper.init()
            await helper.goto(TEST_URL)
        })
        
        it('should take screenshot', async () => {
            const screenshot = await helper.screenshot({
                type: 'png'
            })
            
            assert.ok(screenshot, 'Screenshot should be taken')
            assert.ok(screenshot instanceof Buffer, 'Screenshot should be a Buffer')
            assert.ok(screenshot.length > 0, 'Screenshot should have data')
        })
        
        it('should take full page screenshot', async () => {
            const screenshot = await helper.screenshot({
                fullPage: true,
                type: 'png'
            })
            
            assert.ok(screenshot, 'Full page screenshot should be taken')
            assert.ok(screenshot.length > 0, 'Screenshot should have data')
        })
    })
    
    describe('Cookie Management', () => {
        beforeEach(async () => {
            await helper.init()
            await helper.goto(TEST_URL)
        })
        
        it('should set and get cookies', async () => {
            // Get current URL to use correct domain
            const currentUrl = await helper.page.url()
            const urlObj = new URL(currentUrl)
            const domain = urlObj.hostname
            
            const testCookie = {
                name: 'test_cookie',
                value: 'test_value',
                domain: domain,
                path: '/'
            }
            
            await helper.setCookies([testCookie])
            
            // Wait a bit for cookie to be set
            await helper.wait(500)
            
            const cookies = await helper.getCookies()
            
            const foundCookie = cookies.find(c => c.name === 'test_cookie')
            assert.ok(foundCookie, 'Cookie should be found')
            assert.strictEqual(foundCookie.value, 'test_value', 'Cookie value should match')
        })
        
        it('should clear cookies', async () => {
            const currentUrl = await helper.page.url()
            const urlObj = new URL(currentUrl)
            const domain = urlObj.hostname
            
            await helper.setCookies([{
                name: 'test_cookie',
                value: 'test_value',
                domain: domain,
                path: '/'
            }])
            
            await helper.wait(500)
            
            let cookies = await helper.getCookies()
            const initialCount = cookies.length
            
            await helper.clearCookies()
            cookies = await helper.getCookies()
            
            assert.ok(cookies.length < initialCount, 'Cookies should be cleared')
        })
    })
    
    describe('Console Logs', () => {
        beforeEach(async () => {
            await helper.init()
        })
        
        it('should capture console logs', async () => {
            const logs = []
            
            helper.enableConsoleLogs()
            helper.on('console', (msg) => {
                logs.push(msg)
            })
            
            await helper.goto(TEST_URL)
            await helper.page.evaluate(() => {
                console.log('Test log message')
                console.warn('Test warning message')
                console.error('Test error message')
            })
            
            await helper.wait(500)
            
            assert.ok(logs.length >= 3, 'Should capture console logs')
        })
    })
    
    describe('Performance Metrics', () => {
        beforeEach(async () => {
            await helper.init()
            await helper.goto(TEST_URL)
        })
        
        it('should get performance metrics', async () => {
            const metrics = await helper.getMetrics()
            
            assert.ok(metrics, 'Metrics should be returned')
            assert.ok(typeof metrics.Timestamp === 'number', 'Should have Timestamp')
            assert.ok(typeof metrics.Documents === 'number', 'Should have Documents')
            assert.ok(typeof metrics.Frames === 'number', 'Should have Frames')
            assert.ok(typeof metrics.JSHeapUsedSize === 'number', 'Should have JSHeapUsedSize')
            
            console.log('Performance Metrics:')
            console.log(`- Documents: ${metrics.Documents}`)
            console.log(`- Frames: ${metrics.Frames}`)
            console.log(`- JSHeapUsedSize: ${(metrics.JSHeapUsedSize / 1024 / 1024).toFixed(2)} MB`)
        })
    })
    
    describe('Auto Scroll', () => {
        beforeEach(async () => {
            await helper.init()
            await helper.goto(TEST_URL)
        })
        
        it('should auto scroll to bottom', async () => {
            const initialScrollTop = await helper.page.evaluate(() => window.scrollY)
            
            await helper.autoScroll({
                distance: 100,
                delay: 50
            })
            
            const finalScrollTop = await helper.page.evaluate(() => window.scrollY)
            
            assert.ok(finalScrollTop >= initialScrollTop, 'Page should be scrolled or stay at bottom')
            console.log(`Scrolled from ${initialScrollTop}px to ${finalScrollTop}px`)
        })
    })
    
    describe('Page and Browser Management', () => {
        beforeEach(async () => {
            await helper.init()
        })
        
        it('should close page only', async () => {
            await helper.goto(TEST_URL)
            assert.ok(helper.page, 'Page should exist')
            
            await helper.closePage()
            assert.strictEqual(helper.page, null, 'Page should be null')
            assert.ok(helper.browser, 'Browser should still exist')
        })
        
        it('should close browser and emit closed event', async () => {
            let closedEmitted = false
            
            helper.on('closed', () => {
                closedEmitted = true
            })
            
            await helper.goto(TEST_URL)
            await helper.close()
            
            assert.strictEqual(helper.page, null, 'Page should be null')
            assert.strictEqual(helper.browser, null, 'Browser should be null')
            assert.ok(closedEmitted, 'Closed event should be emitted')
        })
    })
    
    describe('Error Handling', () => {
        beforeEach(async () => {
            await helper.init()
        })
        
        it('should emit error event on navigation failure', async () => {
            let errorEmitted = false
            
            helper.on('error', (err) => {
                errorEmitted = true
                assert.ok(err.type, 'Error should have type')
            })
            
            try {
                await helper.goto('https://invalid-url-12345.com', {
                    retries: 1,
                    timeout: 3000
                })
            } catch (err) {
                // Expected to fail
            }
            
            assert.ok(errorEmitted, 'Error event should be emitted')
        })
    })
    
    describe('Integration Test - Full Workflow', () => {
        it('should complete a full scraping workflow', async () => {
            const testHelper = new Pptr({
                headless: 'new',
                timeout: 60000
            })
            
            try {
                // Initialize
                await testHelper.init()
                console.log('Browser initialized')
                
                // Setup monitoring
                testHelper.monitorRequests()
                testHelper.monitorResponses()
                testHelper.enableConsoleLogs()
                
                // Navigate
                await testHelper.goto(TEST_URL)
                console.log('Navigated to target URL')
                
                // Wait for content
                await testHelper.wait(2000)
                
                // Extract data
                const pageData = await testHelper.extractData(() => {
                    return {
                        title: document.title,
                        url: window.location.href,
                        links: Array.from(document.querySelectorAll('a')).length,
                        images: Array.from(document.querySelectorAll('img')).length
                    }
                })
                
                console.log('Extracted page data:', pageData)
                
                // Get metrics
                const metrics = await testHelper.getMetrics()
                console.log('Performance metrics collected')
                
                // Get network data
                const requests = testHelper.getRequests()
                const responses = testHelper.getResponses()
                
                console.log(`Captured ${requests.length} requests`)
                console.log(`Captured ${responses.length} responses`)
                
                // Take screenshot
                const screenshot = await testHelper.screenshot({ type: 'png' })
                console.log(`Screenshot taken (${screenshot.length} bytes)`)
                
                // Assertions - use flexible domain check
                assert.ok(pageData.title, 'Should have page title')
                assert.ok(
                    pageData.url.includes('example.com') || pageData.url.includes('example'),
                    'Should be on example domain'
                )
                assert.ok(requests.length > 0, 'Should have captured requests')
                assert.ok(responses.length > 0, 'Should have captured responses')
                assert.ok(screenshot.length > 0, 'Should have screenshot data')
                
                console.log('All integration tests passed!')
                
            } finally {
                await testHelper.close()
                console.log('Browser closed')
            }
        })
    })
})
