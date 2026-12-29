const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRepo, git } = require('./helpers');
const { commitAll, getAheadBehind, getBranch, getChanges, push } = require('../dist/utils/git');

test('first push sets the upstream, the next ones reuse it', async (t) => {
    const { repo, remoteDir } = createRepo(t, { remote: true });
    assert.equal(await getAheadBehind(repo), null);
    assert.equal(await push(repo), true);
    assert.deepEqual(await getAheadBehind(repo), { ahead: 0, behind: 0 });

    fs.writeFileSync(path.join(repo, 'new.txt'), 'x');
    assert.equal(await commitAll(repo, 'second'), true);
    assert.deepEqual(await getAheadBehind(repo), { ahead: 1, behind: 0 });
    assert.equal(await push(repo), true);
    assert.equal(git(remoteDir, 'log', '-1', '--format=%s', 'main'), 'second');
});

test('push fails without a remote or on a detached HEAD', async (t) => {
    const { repo } = createRepo(t);
    assert.equal(await push(repo), false);
    git(repo, 'checkout', '--detach');
    assert.equal(await getBranch(repo), null);
    assert.equal(await push(repo), false);
});

test('push reports a rejection', async (t) => {
    const { repo } = createRepo(t, { remote: true });
    await push(repo);
    git(repo, 'commit', '--amend', '-m', 'rewritten');
    assert.equal(await push(repo), false);
});

test('commit messages are never interpreted by a shell', async (t) => {
    const { repo } = createRepo(t);
    const message = 'fix "quotes" $(touch pwned) `touch pwned` & more';
    fs.writeFileSync(path.join(repo, 'a.txt'), 'x');
    assert.equal(await commitAll(repo, message), true);
    assert.equal(git(repo, 'log', '-1', '--format=%s'), message);
    assert.ok(!fs.existsSync(path.join(repo, 'pwned')));
});

test('a commit from a subfolder leaves the rest of the repository alone', async (t) => {
    const { repo } = createRepo(t);
    const sub = path.join(repo, 'packages', 'a');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'in.txt'), 'x');
    fs.writeFileSync(path.join(repo, 'staged.txt'), 'x');
    git(repo, 'add', 'staged.txt');
    assert.equal((await getChanges(sub)).length, 1);
    assert.equal(await commitAll(sub, 'only a'), true);
    assert.equal(git(repo, 'show', '--name-only', '--format=', 'HEAD'), 'packages/a/in.txt');
    assert.deepEqual(await getChanges(repo), ['A  staged.txt']);
});

test('a merge can be concluded from the root', async (t) => {
    const { repo } = createRepo(t);
    git(repo, 'switch', '-c', 'other');
    fs.writeFileSync(path.join(repo, 'other.txt'), 'x');
    git(repo, 'add', '.');
    git(repo, 'commit', '-m', 'other');
    git(repo, 'switch', 'main');
    git(repo, 'merge', '--no-ff', '--no-commit', 'other');
    assert.equal(await commitAll(repo, 'merge'), true);
    assert.equal(git(repo, 'log', '-1', '--format=%P').split(' ').length, 2);
});
