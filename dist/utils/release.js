"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNewRelease = exports.setVersion = exports.buildReleaseMessage = void 0;
const chalk_1 = __importDefault(require("chalk"));
const semver_1 = __importDefault(require("semver"));
const prompts_1 = require("../prompts");
const git_1 = require("./git");
const gitActions_1 = require("./gitActions");
const project_1 = require("./project");
const run_1 = require("./run");
const buildReleaseMessage = (version, message, jiraTasks) => {
    const tasks = jiraTasks.trim();
    return `${tasks ? `${tasks} | ` : ''}${version} - ${message.trim()}`;
};
exports.buildReleaseMessage = buildReleaseMessage;
/** Update the version in package.json and in the lockfile, without creating a tag */
const setVersion = async (projectRoot, version) => {
    const { code, stderr } = await (0, run_1.run)('npm', ['version', version, '--no-git-tag-version'], projectRoot);
    if (code !== 0)
        throw new Error(stderr.trim());
};
exports.setVersion = setVersion;
// Funzione principale che gestisce la release
const createNewRelease = async ({ projectRoot }) => {
    const cwd = projectRoot;
    const currentVersion = (0, project_1.readPackageJson)(cwd).version;
    const { releaseType } = await prompts_1.ReleaseManager.askReleaseType();
    const newVersion = semver_1.default.inc(currentVersion, releaseType);
    if (!newVersion) {
        console.error(chalk_1.default.red(`Invalid version in package.json: ${currentVersion}`));
        return;
    }
    const { jira } = await prompts_1.ReleaseManager.getJiraTasks();
    const { commitMessage } = await prompts_1.ReleaseManager.askCommitMessage();
    const fullCommitMessage = (0, exports.buildReleaseMessage)(newVersion, commitMessage, jira);
    const changes = await (0, git_1.getChanges)(cwd);
    console.log('\nSummary:');
    console.log(`- Current Version: ${currentVersion}`);
    console.log(`- New Version: ${newVersion}`);
    console.log(`- Commit Message: ${fullCommitMessage}`);
    if (changes.length > 0) {
        console.log(chalk_1.default.yellow(`- ${changes.length} changed files will be included in the release commit:`));
        (0, gitActions_1.printChanges)(changes);
    }
    console.log();
    if (!(await prompts_1.ReleaseManager.confirmUpdate(newVersion, currentVersion)).confirm)
        return;
    try {
        await (0, exports.setVersion)(cwd, newVersion);
    }
    catch (error) {
        console.error(chalk_1.default.red(`Error updating version: ${error.message}`));
        return;
    }
    console.log(chalk_1.default.green(`✔ Version updated to: ${newVersion}`));
    if (!await (0, git_1.commitAll)(cwd, fullCommitMessage)) {
        console.error(chalk_1.default.red(`Commit failed: package.json is already at ${newVersion}, but nothing was pushed.`));
        return;
    }
    await (0, git_1.push)(cwd);
};
exports.createNewRelease = createNewRelease;
