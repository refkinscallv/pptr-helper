const { createRequire } = require('module')
const requireESM = createRequire(__filename)

const Pptr = requireESM('./index.js').default

module.exports = Pptr
module.exports.Pptr = Pptr
