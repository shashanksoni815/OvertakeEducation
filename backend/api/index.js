const mod = require('../dist/vercel.cjs');

module.exports = mod && mod.default ? mod.default : mod;
