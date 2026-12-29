import chalk from "chalk";
import inquirer from "inquirer";
import { FirstActionType } from "./inquirerType";
import { cancelByUser } from "./utils/helper";
import { writeCopy } from "./utils/copyright";
import { commitAndPush, pull, showStatus, switchBranch } from "./utils/gitActions";
import { gitCloneFlow } from "./utils/gitClone";
import { verifyNodeModules } from "./utils/node_modules";
import { runScript, securityAudit, showOutdated } from "./utils/npmActions";
import { ProjectContext } from "./utils/project";
import { createNewRelease } from "./utils/release";

const inGitRepo = ({ gitRoot }: ProjectContext) => gitRoot !== null;
const canCommit = ({ gitRoot, hasGitUser }: ProjectContext) => gitRoot !== null && hasGitUser;
const inNpmProject = ({ projectRoot }: ProjectContext) => projectRoot !== null;

export class FirstActions {
    private static actions: FirstActionType[] = [
        { label: "Git status 🔎", action: showStatus, isAvailable: inGitRepo },
        { label: "Git commit & push ⬆️", action: commitAndPush, isAvailable: canCommit },
        { label: "Git pull ⬇️", action: pull, isAvailable: inGitRepo },
        { label: "Switch or create branch 🌿", action: switchBranch, isAvailable: inGitRepo },
        { label: "Git clone 📦", action: gitCloneFlow, isAvailable: () => true },
        {
            label: "Create new release 🚀",
            action: createNewRelease,
            isAvailable: context => canCommit(context) && inNpmProject(context)
        },
        { label: "Run npm script ▶️", action: runScript, isAvailable: inNpmProject },
        { label: "Check outdated dependencies 📈", action: showOutdated, isAvailable: inNpmProject },
        { label: "Security audit 🔒", action: securityAudit, isAvailable: inNpmProject },
        { label: "Verify node_modules 📝", action: verifyNodeModules, isAvailable: inNpmProject },
        { label: "Write copyright ©️", action: writeCopy, isAvailable: inNpmProject },
    ];

    /** Actions that make sense in the analyzed folder */
    static getActions(context: ProjectContext): FirstActionType[] {
        return this.actions.filter(action => action.isAvailable(context));
    }

    /** Show the menu until the user chooses to exit */
    static async printInquirer(context: ProjectContext): Promise<void> {
        while (true) {
            const { action } = await inquirer.prompt([
                {
                    type: 'select',
                    name: 'action',
                    message: chalk.cyanBright("What do you want to do❓ 🤔"),
                    choices: [
                        ...this.getActions(context).map(item => ({ name: chalk.greenBright(item.label), value: item })),
                        { name: chalk.greenBright("Exit 👋"), value: null }
                    ],
                    pageSize: 15
                }
            ]);
            if (!action) return;

            try {
                await action.action(context);
            } catch (error: any) {
                if (error?.name === 'ExitPromptError') cancelByUser();
                console.error(chalk.red(error?.message ?? error));
            }
            console.log();
        }
    }
}
