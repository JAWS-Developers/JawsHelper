const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRepo, git } = require('./helpers');
const inquirer = require('inquirer').default;
const { readPackageJson } = require('../dist/utils/project');
const { buildReleaseMessage, createNewRelease } = require('../dist/utils/release');
const { parseOutdated } = require('../dist/utils/npmActions');
const { repoNameFromUrl } = require('../dist/utils/gitClone');

test('release bumps the version of the launch project, commits and pushes', async (t) => {
    const { repo, remoteDir } = createRepo(t, { remote: true });
    const answers = { releaseType: 'minor', jira: 'JAWS-1', commitMessage: 'new menu', confirm: true };
    t.mock.method(inquirer, 'prompt', async ([question]) => ({ [question.name]: answers[question.name] }));

    await createNewRelease({ cwd: repo, gitRoot: repo, projectRoot: repo, hasGitUser: true });

    assert.equal(readPackageJson(repo).version, '1.3.0');
    assert.equal(git(remoteDir, 'log', '-1', '--format=%s', 'main'), 'JAWS-1 | 1.3.0 - new menu');
});

test('release changes nothing when it is not confirmed', async (t) => {
    const { repo } = createRepo(t);
    const answers = { releaseType: 'major', jira: '', commitMessage: 'x', confirm: false };
    t.mock.method(inquirer, 'prompt', async ([question]) => ({ [question.name]: answers[question.name] }));
    await createNewRelease({ cwd: repo, gitRoot: repo, projectRoot: repo, hasGitUser: true });
    assert.equal(git(repo, 'status', '--porcelain'), '');
});

test('release message includes the Jira tasks only when present', () => {
    assert.equal(buildReleaseMessage('1.0.0', ' msg ', ' '), '1.0.0 - msg');
    assert.equal(buildReleaseMessage('1.0.0', 'msg', 'A-1'), 'A-1 | 1.0.0 - msg');
});

test('npm outdated output is parsed', () => {
    assert.deepEqual(parseOutdated(''), []);
    assert.deepEqual(
        parseOutdated('{"a":{"wanted":"1.1.0","latest":"2.0.0"},"b":[{"current":"1.0.0","wanted":"1.0.0","latest":"3.0.0"}]}'),
        [
            { name: 'a', current: 'missing', wanted: '1.1.0', latest: '2.0.0' },
            { name: 'b', current: '1.0.0', wanted: '1.0.0', latest: '3.0.0' }
        ]
    );
    assert.throws(() => parseOutdated('{"error":{"code":"E401","summary":"Unauthorized"}}'), /Unauthorized/);
});

test('clone folder name is taken from HTTPS and SSH URLs', () => {
    assert.equal(repoNameFromUrl('https://github.com/acme/app.git'), 'app');
    assert.equal(repoNameFromUrl('https://github.com/acme/my.github.io/'), 'my.github.io');
    assert.equal(repoNameFromUrl('git@github.com:app.git'), 'app');
});
