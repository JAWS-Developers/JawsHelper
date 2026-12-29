"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FirstActions = void 0;
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
const inGitRepo = ({ gitRoot }) => gitRoot !== null;
const canCommit = ({ gitRoot, hasGitUser }) => gitRoot !== null && hasGitUser;
const inNpmProject = ({ projectRoot }) => projectRoot !== null;
// Each action loads its own code when chosen, so that the menu opens at once
class FirstActions {
    static actions = [
        { label: "Git status 🔎", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/gitActions")))).showStatus(context), isAvailable: inGitRepo },
        { label: "Git commit & push ⬆️", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/gitActions")))).commitAndPush(context), isAvailable: canCommit },
        { label: "Git pull ⬇️", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/gitActions")))).pull(context), isAvailable: inGitRepo },
        { label: "Switch or create branch 🌿", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/gitActions")))).switchBranch(context), isAvailable: inGitRepo },
        { label: "Git clone 📦", action: async () => (await Promise.resolve().then(() => __importStar(require("./utils/gitClone")))).gitCloneFlow(), isAvailable: () => true },
        {
            label: "Create new release 🚀",
            action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/release")))).createNewRelease(context),
            isAvailable: context => canCommit(context) && inNpmProject(context)
        },
        { label: "Run npm script ▶️", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/npmActions")))).runScript(context), isAvailable: inNpmProject },
        { label: "Check outdated dependencies 📈", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/npmActions")))).showOutdated(context), isAvailable: inNpmProject },
        { label: "Security audit 🔒", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/npmActions")))).securityAudit(context), isAvailable: inNpmProject },
        { label: "Verify node_modules 📝", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/node_modules")))).verifyNodeModules(context), isAvailable: inNpmProject },
        { label: "Write copyright ©️", action: async (context) => (await Promise.resolve().then(() => __importStar(require("./utils/copyright")))).writeCopy(context), isAvailable: inNpmProject },
    ];
    /** Actions that make sense in the analyzed folder */
    static getActions(context) {
        return this.actions.filter(action => action.isAvailable(context));
    }
    /**
     * Ask for the next action. The menu is redrawn when npm announces a new
     * version, but only if the user has not touched the keyboard yet.
     */
    static async askAction(context, update) {
        const redraw = new AbortController();
        let waiting = true;
        const stopWaiting = () => { waiting = false; };
        process.stdin.once('keypress', stopWaiting);
        update.done.then(() => {
            if (waiting && update.hasNews())
                redraw.abort();
        });
        while (true) {
            const notice = update.takeNotice();
            if (notice)
                console.log(chalk_1.default.yellowBright(`\n⬆️  ${notice}\n`));
            try {
                const prompt = inquirer_1.default.createPromptModule({ signal: redraw.signal.aborted ? undefined : redraw.signal });
                const { action } = await prompt([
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
                stopWaiting();
                process.stdin.off('keypress', stopWaiting);
                return action;
            }
            catch (error) {
                if (error?.name !== 'AbortPromptError')
                    throw error;
            }
        }
    }
    /** Show the menu until the user chooses to exit */
    static async printInquirer(context, update) {
        while (true) {
            const action = await this.askAction(context, update);
            if (!action)
                return;
            try {
                await action.action(context);
            }
            catch (error) {
                if (error?.name === 'ExitPromptError')
                    throw error;
                console.error(chalk_1.default.red(error?.message ?? error));
            }
            console.log();
        }
    }
}
exports.FirstActions = FirstActions;
