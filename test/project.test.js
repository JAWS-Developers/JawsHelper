const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRepo, tempDir, writePackage } = require('./helpers');
const { analyzeFolder, findPackageDir, readPackageJson } = require('../dist/utils/project');
const { FirstActions } = require('../dist/inquirer');

const labels = context => FirstActions.getActions(context).map(action => action.label.replace(/[^\w&\s]/g, '').trim());

test('detects the project from a subfolder of the launch repository', async (t) => {
    const { repo } = createRepo(t);
    const sub = path.join(repo, 'src', 'deep');
    fs.mkdirSync(sub, { recursive: true });
    assert.deepEqual((await analyzeFolder(sub)).context, { cwd: sub, gitRoot: repo, projectRoot: repo, hasGitUser: true });
});

test('uses the nearest package.json in a monorepo', async (t) => {
    const { repo } = createRepo(t);
    const pkg = path.join(repo, 'packages', 'a');
    writePackage(pkg);
    const { context } = await analyzeFolder(pkg);
    assert.equal(context.projectRoot, pkg);
    assert.equal(context.gitRoot, repo);
});

test('does not look for package.json above the repository', (t) => {
    const base = tempDir(t);
    writePackage(base);
    const repo = path.join(base, 'repo');
    fs.mkdirSync(repo);
    assert.equal(findPackageDir(repo, repo), null);
    assert.equal(findPackageDir(repo, null), null);
});

test('offers push but no npm action in a repository without package.json', async (t) => {
    const { repo } = createRepo(t);
    fs.rmSync(path.join(repo, 'package.json'));
    const available = labels((await analyzeFolder(repo)).context);
    assert.ok(available.includes('Git commit & push'));
    assert.ok(!available.includes('Create new release'));
    assert.ok(!available.includes('Run npm script'));
});

test('offers npm actions but no Git action in a project without repository', async (t) => {
    const dir = tempDir(t);
    writePackage(dir);
    const available = labels((await analyzeFolder(dir)).context);
    assert.ok(available.includes('Run npm script'));
    assert.ok(!available.includes('Git commit & push'));
    assert.ok(!available.includes('Create new release'));
});

test('offers only the clone in an empty folder', async (t) => {
    assert.deepEqual(labels((await analyzeFolder(tempDir(t))).context), ['Git clone']);
});

test('rejects a package.json that is broken or has no version', async (t) => {
    const dir = tempDir(t);
    writePackage(dir, { name: 'demo' });
    assert.throws(() => readPackageJson(dir), /name and a version/);
    fs.writeFileSync(path.join(dir, 'package.json'), '{');
    assert.equal((await analyzeFolder(dir)).context.projectRoot, null);
});
