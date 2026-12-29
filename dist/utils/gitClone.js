"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.gitCloneFlow = exports.repoNameFromUrl = void 0;
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
const github_1 = require("./github");
const run_1 = require("./run");
/**
 * Format repository for display
 * @param {Repository} repo
 * @returns {string}
 */
const formatRepoChoice = (repo) => {
    const privacyBadge = repo.private ? chalk_1.default.red('🔒 Private') : chalk_1.default.green('🌐 Public');
    const description = repo.description ? chalk_1.default.gray(` - ${repo.description.substring(0, 50)}`) : '';
    return `${privacyBadge} ${chalk_1.default.cyan(repo.full_name)}${description}`;
};
/**
 * Prompt user to select clone method
 * @returns {Promise<string>}
 */
const selectCloneMethod = async () => {
    const { method } = await inquirer_1.default.prompt([
        {
            type: 'select',
            name: 'method',
            message: chalk_1.default.yellowBright('Select clone method:'),
            choices: [
                { name: chalk_1.default.greenBright('HTTPS (recommended)'), value: 'https' },
                { name: chalk_1.default.blueBright('SSH'), value: 'ssh' }
            ]
        }
    ]);
    return method;
};
/**
 * Prompt user to select destination directory
 * @returns {Promise<string>}
 */
const selectDestination = async (repoName) => {
    const { destination } = await inquirer_1.default.prompt([
        {
            type: 'input',
            name: 'destination',
            message: chalk_1.default.greenBright('Enter destination directory (or press Enter for current directory):'),
            default: `./${repoName}`
        }
    ]);
    return destination;
};
/**
 * Clone the selected repository
 * @param {Repository} repo
 * @param {string} method
 * @param {string} destination
 * @returns {Promise<boolean>}
 */
const cloneRepository = async (repo, method, destination) => {
    const cloneUrl = method === 'https' ? repo.clone_url : repo.ssh_url;
    return cloneFromUrl(cloneUrl, destination);
};
/**
 * Clone from URL without authentication
 * @param {string} url
 * @param {string} destination
 * @returns {Promise<boolean>}
 */
const cloneFromUrl = async (url, destination) => {
    const cloned = await (0, run_1.runInteractive)('git', ['clone', '--', url, destination]);
    if (!cloned)
        console.error(chalk_1.default.red('Failed to clone repository'));
    return cloned;
};
/** Default folder name for a repository URL (HTTPS or SSH) */
const repoNameFromUrl = (url) => url.trim().replace(/\/+$/, '').split(/[/:]/).pop().replace(/\.git$/, '');
exports.repoNameFromUrl = repoNameFromUrl;
/**
 * Handle manual URL clone flow
 */
const manualCloneFlow = async () => {
    const { repoUrl } = await inquirer_1.default.prompt([
        {
            type: 'input',
            name: 'repoUrl',
            message: chalk_1.default.greenBright('Enter repository URL (HTTPS or SSH):'),
            validate: (input) => {
                if (!input || input.trim().length === 0) {
                    return 'URL cannot be empty';
                }
                // Validate proper git URL format
                const httpsPattern = /^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/;
                const sshPattern = /^git@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}:.*$/;
                if (!httpsPattern.test(input.trim()) && !sshPattern.test(input.trim())) {
                    return 'Please enter a valid Git URL (HTTPS or SSH format)';
                }
                return true;
            }
        }
    ]);
    // Extract repo name from URL for default destination
    const repoName = (0, exports.repoNameFromUrl)(repoUrl);
    const { destination } = await inquirer_1.default.prompt([
        {
            type: 'input',
            name: 'destination',
            message: chalk_1.default.greenBright('Enter destination directory (or press Enter for current directory):'),
            default: `./${repoName}`
        }
    ]);
    const { confirm } = await inquirer_1.default.prompt([
        {
            type: 'confirm',
            name: 'confirm',
            message: chalk_1.default.yellowBright(`Clone repository to ${chalk_1.default.cyan(destination)}?`),
            default: true
        }
    ]);
    if (!confirm) {
        console.log(chalk_1.default.yellow('Clone cancelled.'));
        return;
    }
    const success = await cloneFromUrl(repoUrl.trim(), destination);
    if (success) {
        console.log(chalk_1.default.green.bold('\n✅ Repository cloned successfully!\n'));
    }
};
/**
 * Main function to handle git clone flow
 */
const gitCloneFlow = async () => {
    console.log(chalk_1.default.magentaBright.bold('\n🚀 Git Clone - Repository Browser\n'));
    // Ask user to choose between authenticated browsing or manual URL
    const { cloneMethod } = await inquirer_1.default.prompt([
        {
            type: 'select',
            name: 'cloneMethod',
            message: chalk_1.default.cyanBright('How would you like to clone a repository?'),
            choices: [
                { name: chalk_1.default.greenBright('📦 Enter repository URL (no authentication required)'), value: 'manual' },
                { name: chalk_1.default.blueBright('🔍 Browse my repositories (requires GitHub authentication)'), value: 'browse' },
                { name: chalk_1.default.red('← Back to main menu'), value: 'back' }
            ]
        }
    ]);
    if (cloneMethod === 'back') {
        return;
    }
    if (cloneMethod === 'manual') {
        await manualCloneFlow();
        return;
    }
    // Authenticate with GitHub for browsing
    const octokit = await (0, github_1.authenticateGitHub)();
    if (!octokit) {
        console.log(chalk_1.default.red('Authentication failed. Returning to main menu...'));
        return;
    }
    // Get all repositories
    const repositories = await (0, github_1.getAllRepositories)(octokit);
    if (repositories.length === 0) {
        console.log(chalk_1.default.yellow('No repositories found.'));
        return;
    }
    // Sort repositories by updated date (most recent first)
    repositories.sort((a, b) => {
        const dateA = new Date(a.updated_at || 0).getTime();
        const dateB = new Date(b.updated_at || 0).getTime();
        return dateB - dateA;
    });
    // Create choices for inquirer
    const choices = repositories.map(repo => ({
        name: formatRepoChoice(repo),
        value: repo
    }));
    // Add separator and back option
    choices.push(new inquirer_1.default.Separator(), { name: chalk_1.default.red('← Back to main menu'), value: null });
    // Prompt user to select repository
    const { selectedRepo } = await inquirer_1.default.prompt([
        {
            type: 'select',
            name: 'selectedRepo',
            message: chalk_1.default.cyanBright(`Select a repository to clone (${repositories.length} repositories):`),
            choices: choices,
            pageSize: 15
        }
    ]);
    // If user selected back, return to main menu
    if (!selectedRepo) {
        return;
    }
    // Select clone method
    const method = await selectCloneMethod();
    // Select destination
    const destination = await selectDestination(selectedRepo.name);
    // Confirm clone
    const { confirm } = await inquirer_1.default.prompt([
        {
            type: 'confirm',
            name: 'confirm',
            message: chalk_1.default.yellowBright(`Clone ${chalk_1.default.cyan(selectedRepo.full_name)} to ${chalk_1.default.cyan(destination)}?`),
            default: true
        }
    ]);
    if (!confirm) {
        console.log(chalk_1.default.yellow('Clone cancelled.'));
        return;
    }
    // Clone repository
    const success = await cloneRepository(selectedRepo, method, destination);
    if (success) {
        console.log(chalk_1.default.green.bold('\n✅ Repository cloned successfully!\n'));
    }
};
exports.gitCloneFlow = gitCloneFlow;
