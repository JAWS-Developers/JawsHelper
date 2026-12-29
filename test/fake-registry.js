// Preloaded by the CLI test: npm answers with version 99.0.0 once the menu is open
const https = require('node:https');
const { PassThrough } = require('node:stream');

https.get = (url, options, callback) => {
    setTimeout(() => {
        const response = new PassThrough();
        callback(response);
        response.end(JSON.stringify({ latest: '99.0.0' }));
    }, 1500);
    return new PassThrough();
};
