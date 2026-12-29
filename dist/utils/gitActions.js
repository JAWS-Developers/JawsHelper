"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.switchBranch = exports.pull = exports.commitAndPush = exports.showStatus = exports.printChanges = void 0;
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
const prompts_1 = require("../prompts");
const git_1 = require("./git");
const run_1 = require("./run");
const MAX_LISTED_FILES = 20;
const printChanges = (changes) => {
    changes.slice(0, MAX_LISTED_FILES).forEach(change => console.log(`  ${change}`));
    if (changes.length > MAX_LISTED_FILES) {
        console.log(chalk_1.default.gray(`  ...and ${changes.length - MAX_LISTED_FILES} more`));
    }
};
exports.printChanges = printChanges;
const showStatus = async ({ gitRoot }) => {
    const cwd = gitRoot;
    const [branch, sync, changes, lastCommit] = await Promise.all([
        (0, git_1.getBranch)(cwd),
        (0, git_1.getAheadBehind)(cwd),
        (0, git_1.getChanges)(cwd),
        (0, run_1.run)('git', ['log', '-1', '--format=%h %s (%an, %ar)'], cwd)
    ]);
    console.log(`\nBranch: ${chalk_1.default.cyan(branch ?? 'detached HEAD')}`);
    console.log(`Remote: ${sync ? `${sync.ahead} to push, ${sync.behind} to pull (as of the last fetch)` : 'no upstream branch'}`);
    console.log(`Last commit: ${lastCommit.code === 0 ? lastCommit.stdout.trim() : 'none'}`);
    console.log(changes.length === 0 ? chalk_1.default.green('Working directory clean') : chalk_1.default.yellow(`${changes.length} changed files:`));
    (0, exports.printChanges)(changes);
};
exports.showStatus = showStatus;
const commitAndPush = async ({ gitRoot }) => {
    const cwd = gitRoot;
    const changes = await (0, git_1.getChanges)(cwd);
    if (changes.length === 0) {
        console.log(chalk_1.default.green('Nothing to commit.'));
        const sync = await (0, git_1.getAheadBehind)(cwd);
        if (sync?.ahead === 0) {
            console.log(chalk_1.default.green('Nothing to push.'));
            return;
        }
        if ((await prompts_1.ReleaseManager.confirmPush()).confirm)
            await (0, git_1.push)(cwd);
        return;
    }
    console.log(chalk_1.default.yellow(`\n${changes.length} files will be committed:`));
    (0, exports.printChanges)(changes);
    const { commitMessage } = await prompts_1.ReleaseManager.askCommitMessage();
    if (!(await prompts_1.ReleaseManager.confirmPush()).confirm)
        return;
    if (await (0, git_1.commitAll)(cwd, commitMessage.trim()))
        await (0, git_1.push)(cwd);
    else
        console.error(chalk_1.default.red('Commit failed, nothing was pushed.'));
};
exports.commitAndPush = commitAndPush;
const pull = async ({ gitRoot }) => {
    // Fast-forward only: never creates merge commits or conflicts behind the user's back
    const pulled = await (0, run_1.runInteractive)('git', ['pull', '--ff-only'], gitRoot);
    if (!pulled)
        console.error(chalk_1.default.red('Pull failed: see the Git message above.'));
};
exports.pull = pull;
const switchBranch = async ({ gitRoot }) => {
    const cwd = gitRoot;
    const [current, branches] = await Promise.all([(0, git_1.getBranch)(cwd), (0, git_1.getLocalBranches)(cwd)]);
    const others = branches.filter(branch => branch !== current);
    const { target } = await inquirer_1.default.prompt([
        {
            type: 'select',
            name: 'target',
            message: chalk_1.default.cyanBright(`Current branch: ${current ?? 'detached HEAD'}. Switch to:`),
            choices: [
                { name: chalk_1.default.greenBright('+ Create a new branch'), value: { create: true } },
                ...others.map(branch => ({ name: branch, value: { branch } })),
                { name: chalk_1.default.red('← Back to main menu'), value: null }
            ],
            pageSize: 15
        }
    ]);
    if (!target)
        return;
    if (!target.create) {
        await (0, run_1.runInteractive)('git', ['switch', target.branch], cwd);
        return;
    }
    const { name } = await inquirer_1.default.prompt([
        {
            type: 'input',
            name: 'name',
            message: chalk_1.default.greenBright('New branch name:'),
            validate: async (input) => (await (0, run_1.run)('git', ['check-ref-format', '--branch', input.trim()], cwd)).code === 0 || 'Invalid branch name'
        }
    ]);
    await (0, run_1.runInteractive)('git', ['switch', '-c', name.trim()], cwd);
};
exports.switchBranch = switchBranch;
