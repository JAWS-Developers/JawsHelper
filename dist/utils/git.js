"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.push = exports.commitAll = exports.getAheadBehind = exports.getChanges = exports.getLocalBranches = exports.getBranch = exports.getGitRoot = exports.checkGitLogin = exports.checkGitInstalled = void 0;
const path_1 = __importDefault(require("path"));
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const run_1 = require("./run");
/** Check if Git is installed */
const checkGitInstalled = async () => {
    const spinner = (0, ora_1.default)(chalk_1.default.yellow('Checking if Git is installed...')).start();
    const { code } = await (0, run_1.run)('git', ['--version']);
    if (code === 0)
        spinner.succeed('Git is installed');
    else
        spinner.fail('Git is not installed or not found in PATH');
    return code === 0;
};
exports.checkGitInstalled = checkGitInstalled;
/** Check if Git has a user name, needed to create commits */
const checkGitLogin = async (cwd) => {
    const spinner = (0, ora_1.default)(chalk_1.default.yellow('Checking the Git user...')).start();
    const { stdout } = await (0, run_1.run)('git', ['config', '--get', 'user.name'], cwd);
    const name = stdout.trim();
    if (name)
        spinner.succeed(`Git user: ${name}`);
    else
        spinner.fail('Git user not configured (run: git config --global user.name "Your Name")');
    return name !== '';
};
exports.checkGitLogin = checkGitLogin;
/** Get the root of the Git repository that contains cwd */
const getGitRoot = async (cwd) => {
    const spinner = (0, ora_1.default)(chalk_1.default.yellow('Checking for Git repository...')).start();
    const { code, stdout } = await (0, run_1.run)('git', ['rev-parse', '--show-toplevel'], cwd);
    const root = stdout.replace(/\r?\n$/, '');
    if (code !== 0 || !root) {
        spinner.warn('Git repository not found');
        return null;
    }
    spinner.succeed(`Git repository found (${root})`);
    return path_1.default.resolve(root);
};
exports.getGitRoot = getGitRoot;
/** Current branch, or null when HEAD is detached */
const getBranch = async (cwd) => {
    const { code, stdout } = await (0, run_1.run)('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], cwd);
    return code === 0 ? stdout.trim() : null;
};
exports.getBranch = getBranch;
const getLocalBranches = async (cwd) => {
    const { stdout } = await (0, run_1.run)('git', ['for-each-ref', '--format=%(refname:short)', 'refs/heads'], cwd);
    return stdout.split('\n').map(line => line.trim()).filter(Boolean);
};
exports.getLocalBranches = getLocalBranches;
/** Changed files below cwd, in the short format of git status */
const getChanges = async (cwd) => {
    const { code, stdout, stderr } = await (0, run_1.run)('git', ['-c', 'core.quotePath=false', 'status', '--porcelain', '--untracked-files=all', '--', '.'], cwd);
    if (code !== 0)
        throw new Error(`Unable to read the Git status: ${stderr.trim()}`);
    return stdout.split('\n').filter(Boolean);
};
exports.getChanges = getChanges;
/** Commits to push and to pull, or null when the branch has no upstream */
const getAheadBehind = async (cwd) => {
    const { code, stdout } = await (0, run_1.run)('git', ['rev-list', '--left-right', '--count', '@{upstream}...HEAD'], cwd);
    if (code !== 0)
        return null;
    const [behind, ahead] = stdout.trim().split(/\s+/).map(Number);
    return { ahead, behind };
};
exports.getAheadBehind = getAheadBehind;
/**
 * Commit every change below cwd. Files staged elsewhere in the repository are left alone.
 * At the root no path is given, because Git refuses it while concluding a merge.
 */
const commitAll = async (cwd, message) => {
    if (!await (0, run_1.runInteractive)('git', ['add', '-A', '--', '.'], cwd))
        return false;
    const prefix = (await (0, run_1.run)('git', ['rev-parse', '--show-prefix'], cwd)).stdout.trim();
    return (0, run_1.runInteractive)('git', ['commit', '-m', message, ...(prefix ? ['--', '.'] : [])], cwd);
};
exports.commitAll = commitAll;
/** Push the current branch, setting the upstream the first time */
const push = async (cwd) => {
    const branch = await (0, exports.getBranch)(cwd);
    if (!branch) {
        console.error(chalk_1.default.red('You are not on a branch (detached HEAD): switch to a branch before pushing.'));
        return false;
    }
    const args = ['push'];
    const upstream = await (0, run_1.run)('git', ['config', '--get', `branch.${branch}.merge`], cwd);
    if (upstream.code !== 0) {
        const remotes = (await (0, run_1.run)('git', ['remote'], cwd)).stdout.split('\n').map(r => r.trim()).filter(Boolean);
        const remote = remotes.includes('origin') ? 'origin' : remotes[0];
        if (!remote) {
            console.error(chalk_1.default.red('No remote configured (run: git remote add origin <url>).'));
            return false;
        }
        args.push('--set-upstream', remote, branch);
    }
    const pushed = await (0, run_1.runInteractive)('git', args, cwd);
    if (pushed)
        console.log(chalk_1.default.green('✔ Changes pushed successfully'));
    else
        console.error(chalk_1.default.red('Push failed. If the remote has new commits, use "Git pull" and try again.'));
    return pushed;
};
exports.push = push;
