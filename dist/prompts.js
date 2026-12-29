"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReleaseManager = void 0;
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
class ReleaseManager {
    static async askReleaseType() {
        return await inquirer_1.default.prompt([
            {
                type: 'select',
                name: 'releaseType',
                message: chalk_1.default.yellowBright('What type of release is it? 🛠️'),
                choices: [
                    { name: chalk_1.default.greenBright('major 🚀'), value: "major" },
                    { name: chalk_1.default.blueBright('minor 🟦'), value: "minor" },
                    { name: chalk_1.default.gray('patch 🛠️'), value: "patch" }
                ],
            },
        ]);
    }
    static async getJiraTasks() {
        return inquirer_1.default.prompt([
            {
                type: "input",
                name: "jira",
                message: chalk_1.default.blueBright("Insert all solved Jira tasks 📝:")
            }
        ]);
    }
    static async confirmUpdate(newVersion, currentVersion) {
        return await inquirer_1.default.prompt([
            {
                type: "confirm",
                name: "confirm",
                message: chalk_1.default.magentaBright(`Update the version to: ${chalk_1.default.cyanBright(newVersion)} (Current version: ${chalk_1.default.cyanBright(currentVersion)})?`)
            }
        ]);
    }
    static async confirmPush() {
        return await inquirer_1.default.prompt([
            {
                type: "confirm",
                name: "confirm",
                message: chalk_1.default.yellowBright(`The project will be pushed to GitHub. Confirm? 🤖`)
            }
        ]);
    }
    static async askCommitMessage() {
        return await inquirer_1.default.prompt([
            {
                type: "input",
                name: "commitMessage",
                message: chalk_1.default.greenBright("Insert commit message 📝:"),
                validate: (input) => input.trim() !== "" || "The commit message cannot be empty"
            }
        ]);
    }
}
exports.ReleaseManager = ReleaseManager;
