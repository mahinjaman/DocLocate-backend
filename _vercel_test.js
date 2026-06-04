const http = require('http');
require('ts-node/register');
const handler = require('./api/index.ts').default;
http.createServer((req, res) => handler(req, res)).listen(5199, () => console.log('listening'));
