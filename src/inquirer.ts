import chalk from "chalk";
import inquirer from "inquirer";
import { FirstActionType } from "./inquirerType";
import { ProjectContext } from "./utils/project";
import { UpdateCheck } from "./utils/update";

const inGitRepo = ({ gitRoot }: ProjectContext) => gitRoot !== null;
const canCommit = ({ gitRoot, hasGitUser }: ProjectContext) => gitRoot !== null && hasGitUser;
const inNpmProject = ({ projectRoot }: ProjectContext) => projectRoot !== null;

// Each action loads its own code when chosen, so that the menu opens at once
export class FirstActions {
    private static actions: FirstActionType[] = [
        { label: "Git status 🔎", action: async context => (await import("./utils/gitActions")).showStatus(context), isAvailable: inGitRepo },
        { label: "Git commit & push ⬆️", action: async context => (await import("./utils/gitActions")).commitAndPush(context), isAvailable: canCommit },
        { label: "Git pull ⬇️", action: async context => (await import("./utils/gitActions")).pull(context), isAvailable: inGitRepo },
        { label: "Switch or create branch 🌿", action: async context => (await import("./utils/gitActions")).switchBranch(context), isAvailable: inGitRepo },
        { label: "Git clone 📦", action: async () => (await import("./utils/gitClone")).gitCloneFlow(), isAvailable: () => true },
        {
            label: "Create new release 🚀",
            action: async context => (await import("./utils/release")).createNewRelease(context),
            isAvailable: context => canCommit(context) && inNpmProject(context)
        },
        { label: "Run npm script ▶️", action: async context => (await import("./utils/npmActions")).runScript(context), isAvailable: inNpmProject },
        { label: "Check outdated dependencies 📈", action: async context => (await import("./utils/npmActions")).showOutdated(context), isAvailable: inNpmProject },
        { label: "Security audit 🔒", action: async context => (await import("./utils/npmActions")).securityAudit(context), isAvailable: inNpmProject },
        { label: "Verify node_modules 📝", action: async context => (await import("./utils/node_modules")).verifyNodeModules(context), isAvailable: inNpmProject },
        { label: "Write copyright ©️", action: async context => (await import("./utils/copyright")).writeCopy(context), isAvailable: inNpmProject },
    ];

    /** Actions that make sense in the analyzed folder */
    static getActions(context: ProjectContext): FirstActionType[] {
        return this.actions.filter(action => action.isAvailable(context));
    }

    /**
     * Ask for the next action. The menu is redrawn when npm announces a new
     * version, but only if the user has not touched the keyboard yet.
     */
    private static async askAction(context: ProjectContext, update: UpdateCheck): Promise<FirstActionType | null> {
        const redraw = new AbortController();
        let waiting = true;
        const stopWaiting = () => { waiting = false; };
        process.stdin.once('keypress', stopWaiting);
        update.done.then(() => {
            if (waiting && update.hasNews()) redraw.abort();
        });

        while (true) {
            const notice = update.takeNotice();
            if (notice) console.log(chalk.yellowBright(`\n⬆️  ${notice}\n`));
            try {
                const prompt = inquirer.createPromptModule({ signal: redraw.signal.aborted ? undefined : redraw.signal });
                const { action } = await prompt([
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
                stopWaiting();
                process.stdin.off('keypress', stopWaiting);
                return action;
            } catch (error: any) {
                if (error?.name !== 'AbortPromptError') throw error;
            }
        }
    }

    /** Show the menu until the user chooses to exit */
    static async printInquirer(context: ProjectContext, update: UpdateCheck): Promise<void> {
        while (true) {
            const action = await this.askAction(context, update);
            if (!action) return;

            try {
                await action.action(context);
            } catch (error: any) {
                if (error?.name === 'ExitPromptError') throw error;
                console.error(chalk.red(error?.message ?? error));
            }
            console.log();
        }
    }
}
