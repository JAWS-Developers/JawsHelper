const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const path = require('node:path');
const { createRepo } = require('./helpers');
const { version } = require('../package.json');

const cli = path.join(__dirname, '..', 'dist', 'entry.js');

test('--version prints the installed version', () => {
    assert.equal(execFileSync(process.execPath, [cli, '--version'], { encoding: 'utf8' }).trim(), version);
});

test('starts and shows the full menu in a repository where it is not installed', { timeout: 30000 }, async (t) => {
    const { repo } = createRepo(t);
    const child = spawn(process.execPath, [cli], { cwd: repo });
    let output = '';
    await new Promise((resolve) => {
        const collect = (chunk) => {
            output += chunk;
            if (output.includes('Exit')) child.kill();
        };
        child.stdout.on('data', collect);
        child.stderr.on('data', collect);
        child.on('close', resolve);
    });
    assert.match(output, /npm project found: demo@1\.2\.3/);
    assert.match(output, /Git commit & push/);
    assert.match(output, /Create new release/);
});
