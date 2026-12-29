const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { tempDir } = require('./helpers');
const { isNewer, UpdateCheck } = require('../dist/utils/update');

const setup = (t) => {
    // The check is disabled on CI, but here it is what we are testing
    const { CI, NO_UPDATE_NOTIFIER } = process.env;
    delete process.env.CI;
    delete process.env.NO_UPDATE_NOTIFIER;
    t.after(() => {
        if (CI !== undefined) process.env.CI = CI;
        if (NO_UPDATE_NOTIFIER !== undefined) process.env.NO_UPDATE_NOTIFIER = NO_UPDATE_NOTIFIER;
    });
    return path.join(tempDir(t), 'config', 'latest-version');
};

test('versions are compared as numbers', () => {
    assert.ok(isNewer('4.0.10', '4.0.9'));
    assert.ok(isNewer('10.0.0', '9.9.9'));
    assert.ok(!isNewer('4.0.0', '4.0.0'));
    assert.ok(!isNewer('3.9.9', '4.0.0'));
    for (const invalid of [null, undefined, 5, '', 'latest', '5.0.0-beta.1', '5.0.0\u001b[31m']) {
        assert.ok(!isNewer(invalid, '4.0.0'));
    }
});

test('a new version is announced once and remembered for the next launch', async (t) => {
    const cache = setup(t);
    const first = new UpdateCheck('4.0.0', async () => '4.1.0', cache);
    assert.equal(first.takeNotice(), null);
    await first.done;
    assert.match(first.takeNotice(), /4\.0\.0 → 4\.1\.0/);
    assert.equal(first.takeNotice(), null);

    // Offline: the version seen by the previous launch is announced at once
    const second = new UpdateCheck('4.0.0', async () => null, cache);
    assert.match(second.takeNotice(), /4\.1\.0/);
    await second.done;
    assert.equal(second.hasNews(), false);

    const updated = new UpdateCheck('4.1.0', async () => '4.1.0', cache);
    await updated.done;
    assert.equal(updated.hasNews(), false);
});

test('NO_UPDATE_NOTIFIER disables the check', async (t) => {
    const cache = setup(t);
    process.env.NO_UPDATE_NOTIFIER = '1';
    t.after(() => { delete process.env.NO_UPDATE_NOTIFIER; });
    const update = new UpdateCheck('4.0.0', () => assert.fail('must not reach npm'), cache);
    await update.done;
    assert.equal(update.hasNews(), false);
    assert.ok(!fs.existsSync(cache));
});
