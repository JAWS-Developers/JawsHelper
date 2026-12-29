import chalk from 'chalk';
import semver from 'semver';
import { ReleaseManager } from '../prompts';
import { commitAll, getChanges, push } from './git';
import { printChanges } from './gitActions';
import { ProjectContext, readPackageJson } from './project';
import { run } from './run';

export const buildReleaseMessage = (version: string, message: string, jiraTasks: string): string => {
    const tasks = jiraTasks.trim();
    return `${tasks ? `${tasks} | ` : ''}${version} - ${message.trim()}`;
};

/** Update the version in package.json and in the lockfile, without creating a tag */
export const setVersion = async (projectRoot: string, version: string): Promise<void> => {
    const { code, stderr } = await run('npm', ['version', version, '--no-git-tag-version'], projectRoot);
    if (code !== 0) throw new Error(stderr.trim());
};

// Funzione principale che gestisce la release
export const createNewRelease = async ({ projectRoot }: ProjectContext): Promise<void> => {
    const cwd = projectRoot!;
    const currentVersion = readPackageJson(cwd).version;
    const { releaseType } = await ReleaseManager.askReleaseType();
    const newVersion = semver.inc(currentVersion, releaseType);
    if (!newVersion) {
        console.error(chalk.red(`Invalid version in package.json: ${currentVersion}`));
        return;
    }

    const { jira } = await ReleaseManager.getJiraTasks();
    const { commitMessage } = await ReleaseManager.askCommitMessage();
    const fullCommitMessage = buildReleaseMessage(newVersion, commitMessage, jira);
    const changes = await getChanges(cwd);

    console.log('\nSummary:');
    console.log(`- Current Version: ${currentVersion}`);
    console.log(`- New Version: ${newVersion}`);
    console.log(`- Commit Message: ${fullCommitMessage}`);
    if (changes.length > 0) {
        console.log(chalk.yellow(`- ${changes.length} changed files will be included in the release commit:`));
        printChanges(changes);
    }
    console.log();

    if (!(await ReleaseManager.confirmUpdate(newVersion, currentVersion)).confirm) return;

    try {
        await setVersion(cwd, newVersion);
    } catch (error: any) {
        console.error(chalk.red(`Error updating version: ${error.message}`));
        return;
    }
    console.log(chalk.green(`✔ Version updated to: ${newVersion}`));

    if (!await commitAll(cwd, fullCommitMessage)) {
        console.error(chalk.red(`Commit failed: package.json is already at ${newVersion}, but nothing was pushed.`));
        return;
    }
    await push(cwd);
};
