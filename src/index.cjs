const { createRequire } = require('module')
const { fileURLToPath } = require('url')
const path = require('path')

const requireESM = createRequire(import.meta.url || __filename)

let Pptr

try {
  const esmPath = path.join(__dirname, 'pptr.js')
  Pptr = requireESM(esmPath).default || requireESM(esmPath)
} catch (e) {
  const PptrModule = require('./pptr.js')
  Pptr = PptrModule.default || PptrModule
}

module.exports = Pptr
module.exports.Pptr = Pptr
module.exports.default = Pptr
