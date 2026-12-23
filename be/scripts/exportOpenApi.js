// npm run docs:export → writes docs/openapi.json (handy for Postman / client generators)
process.env.NODE_ENV = 'test';
const { app } = require('../tests/helpers/testApp');
const { buildSpec } = require('../docs/openapi');
require('fs').writeFileSync(require('path').join(__dirname, '../docs/openapi.json'), JSON.stringify(buildSpec(app), null, 2));
console.log('wrote docs/openapi.json');
