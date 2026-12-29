"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FirstActions = void 0;
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
const helper_1 = require("./utils/helper");
const copyright_1 = require("./utils/copyright");
const gitActions_1 = require("./utils/gitActions");
const gitClone_1 = require("./utils/gitClone");
const node_modules_1 = require("./utils/node_modules");
const npmActions_1 = require("./utils/npmActions");
const release_1 = require("./utils/release");
const inGitRepo = ({ gitRoot }) => gitRoot !== null;
const canCommit = ({ gitRoot, hasGitUser }) => gitRoot !== null && hasGitUser;
const inNpmProject = ({ projectRoot }) => projectRoot !== null;
class FirstActions {
    static actions = [
        { label: "Git status 🔎", action: gitActions_1.showStatus, isAvailable: inGitRepo },
        { label: "Git commit & push ⬆️", action: gitActions_1.commitAndPush, isAvailable: canCommit },
        { label: "Git pull ⬇️", action: gitActions_1.pull, isAvailable: inGitRepo },
        { label: "Switch or create branch 🌿", action: gitActions_1.switchBranch, isAvailable: inGitRepo },
        { label: "Git clone 📦", action: gitClone_1.gitCloneFlow, isAvailable: () => true },
        {
            label: "Create new release 🚀",
            action: release_1.createNewRelease,
            isAvailable: context => canCommit(context) && inNpmProject(context)
        },
        { label: "Run npm script ▶️", action: npmActions_1.runScript, isAvailable: inNpmProject },
        { label: "Check outdated dependencies 📈", action: npmActions_1.showOutdated, isAvailable: inNpmProject },
        { label: "Security audit 🔒", action: npmActions_1.securityAudit, isAvailable: inNpmProject },
        { label: "Verify node_modules 📝", action: node_modules_1.verifyNodeModules, isAvailable: inNpmProject },
        { label: "Write copyright ©️", action: copyright_1.writeCopy, isAvailable: inNpmProject },
    ];
    /** Actions that make sense in the analyzed folder */
    static getActions(context) {
        return this.actions.filter(action => action.isAvailable(context));
    }
    /** Show the menu until the user chooses to exit */
    static async printInquirer(context) {
        while (true) {
            const { action } = await inquirer_1.default.prompt([
                {
                    type: 'select',
                    name: 'action',
                    message: chalk_1.default.cyanBright("What do you want to do❓ 🤔"),
                    choices: [
                        ...this.getActions(context).map(item => ({ name: chalk_1.default.greenBright(item.label), value: item })),
                        { name: chalk_1.default.greenBright("Exit 👋"), value: null }
                    ],
                    pageSize: 15
                }
            ]);
            if (!action)
                return;
            try {
                await action.action(context);
            }
            catch (error) {
                if (error?.name === 'ExitPromptError')
                    (0, helper_1.cancelByUser)();
                console.error(chalk_1.default.red(error?.message ?? error));
            }
            console.log();
        }
    }
}
exports.FirstActions = FirstActions;
