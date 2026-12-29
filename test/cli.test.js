const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const path = require('node:path');
const { createRepo, tempDir } = require('./helpers');
const { version } = require('../package.json');

const cli = path.join(__dirname, '..', 'dist', 'entry.js');

test('--version prints the installed version', () => {
    assert.equal(execFileSync(process.execPath, [cli, '--version'], { encoding: 'utf8' }).trim(), version);
});

/** Launch the CLI and collect its output until it contains the given text */
const launchUntil = async (t, text, cwd, env, nodeArgs = []) => {
    const home = tempDir(t);
    const child = spawn(process.execPath, [...nodeArgs, cli], {
        cwd,
        env: { ...process.env, HOME: home, USERPROFILE: home, ...env }
    });
    let output = '';
    await new Promise((resolve) => {
        const collect = (chunk) => {
            output += chunk;
            if (output.includes(text)) child.kill();
        };
        child.stdout.on('data', collect);
        child.stderr.on('data', collect);
        child.on('close', resolve);
    });
    return output;
};

test('starts and shows the full menu in a repository where it is not installed', { timeout: 30000 }, async (t) => {
    const { repo } = createRepo(t);
    const output = await launchUntil(t, 'Exit', repo, { NO_UPDATE_NOTIFIER: '1' });
    assert.match(output, /npm project found: demo@1\.2\.3/);
    assert.match(output, /Git commit & push/);
    assert.match(output, /Create new release/);
});

test('announces a new version even when npm answers after the menu', { timeout: 30000 }, async (t) => {
    const { repo } = createRepo(t);
    const env = { NO_UPDATE_NOTIFIER: '', CI: '' };
    const output = await launchUntil(t, 'npm install --global', repo, env, ['--require', path.join(__dirname, 'fake-registry.js')]);
    assert.match(output, /→ 99\.0\.0/);
    assert.ok(output.indexOf('Exit') < output.indexOf('99.0.0'), 'the menu must not wait for npm');
});

test('starting does not load the code of the single actions', () => {
    const heavy = ['depcheck', '@octokit/rest', 'cli-table3', 'ora'];
    const script = `
        require(${JSON.stringify(path.join(__dirname, '..', 'dist', 'menu.js'))});
        const files = Object.keys(require.cache).map(file => file.replaceAll('\\\\', '/'));
        console.log(JSON.stringify(${JSON.stringify(heavy)}.filter(name => files.some(file => file.includes('/node_modules/' + name + '/')))));`;
    assert.equal(execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }).trim(), '[]');
});
