'use strict';

const config = require('../src/config');
const { createRequestHandler } = require('../src/server');

const handler = createRequestHandler(config);

module.exports = (req, res) => handler(req, res);
