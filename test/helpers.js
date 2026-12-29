const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Keep the tests independent from the Git configuration of the machine
process.env.GIT_CONFIG_GLOBAL = os.devNull;
process.env.GIT_CONFIG_NOSYSTEM = '1';

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();

const tempDir = (t) => {
    const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'jaws-helper-')));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
    return dir;
};

const writePackage = (dir, content = { name: 'demo', version: '1.2.3' }) => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(content));
};

/** Repository with one commit and, optionally, a local bare remote */
const createRepo = (t, { remote = false } = {}) => {
    const base = tempDir(t);
    const repo = path.join(base, 'repo');
    fs.mkdirSync(repo);
    git(repo, 'init', '-b', 'main');
    git(repo, 'config', 'user.name', 'Test');
    git(repo, 'config', 'user.email', 'test@example.com');
    writePackage(repo);
    git(repo, 'add', '.');
    git(repo, 'commit', '-m', 'init');
    const remoteDir = path.join(base, 'remote.git');
    if (remote) {
        git(base, 'init', '--bare', '-b', 'main', remoteDir);
        git(repo, 'remote', 'add', 'origin', remoteDir);
    }
    return { repo, remoteDir };
};

module.exports = { git, tempDir, writePackage, createRepo };
