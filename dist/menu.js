"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startMenu = void 0;
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = require("./inquirer");
// Fancy ASCII Art Title
const title = `
       ██╗  █████╗ ██╗    ██╗███████╗
       ██║ ██╔══██╗██║    ██║██╔════╝
       ██║ ███████║██║ █╗ ██║███████╗
  ██   ██║ ██╔══██║██║███╗██║╚════██║
  ╚█████╔╝ ██║  ██║╚███╔███╔╝███████║
   ╚════╝  ╚═╝  ╚═╝ ╚══╝╚══╝ ╚══════╝
`;
const startMenu = async (version, { context, messages }, update) => {
    console.log(chalk_1.default.blueBright.bold(title));
    console.log(chalk_1.default.greenBright("🌊 Welcome to ") +
        chalk_1.default.bold.underline("JAWS Helper") +
        chalk_1.default.greenBright(` v${version}! 🚀`));
    messages.forEach(({ ok, text }) => console.log(`${ok ? chalk_1.default.green("✔") : chalk_1.default.yellow("⚠")} ${text}`));
    if (context.gitRoot && context.projectRoot && context.hasGitUser) {
        console.log(chalk_1.default.cyanBright("All systems operational! ✅"));
    }
    else {
        console.log(chalk_1.default.yellowBright("⚠️  Some features are hidden: they need a Git repository with a configured user and/or an npm project"));
    }
    await inquirer_1.FirstActions.printInquirer(context, update);
};
exports.startMenu = startMenu;
