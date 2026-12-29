import chalk from "chalk";
import inquirer from "inquirer";

export class ReleaseManager {

    static async askReleaseType() {
        return await inquirer.prompt([
            {
                type: 'select',
                name: 'releaseType',
                message: chalk.yellowBright('What type of release is it? 🛠️'),
                choices: [
                    { name: chalk.greenBright('major 🚀'), value: "major" },
                    { name: chalk.blueBright('minor 🟦'), value: "minor" },
                    { name: chalk.gray('patch 🛠️'), value: "patch" }
                ],
            },
        ]);
    }

    static async getJiraTasks() {
        return inquirer.prompt([
            {
                type: "input",
                name: "jira",
                message: chalk.blueBright("Insert all solved Jira tasks 📝:")
            }
        ]);
    }

    static async confirmUpdate(newVersion: string, currentVersion: string) {
        return await inquirer.prompt([
            {
                type: "confirm",
                name: "confirm",
                message: chalk.magentaBright(`Update the version to: ${chalk.cyanBright(newVersion)} (Current version: ${chalk.cyanBright(currentVersion)})?`)
            }
        ])
    }

    static async confirmPush() {
        return await inquirer.prompt([
            {
                type: "confirm",
                name: "confirm",
                message: chalk.yellowBright(`The project will be pushed to GitHub. Confirm? 🤖`)
            }
        ])
    }

    static async askCommitMessage() {
        return await inquirer.prompt([
            {
                type: "input",
                name: "commitMessage",
                message: chalk.greenBright("Insert commit message 📝:"),
                validate: (input: string) => input.trim() !== "" || "The commit message cannot be empty"
            }
        ]);
    }
}
