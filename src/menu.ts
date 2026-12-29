import chalk from "chalk";
import { FirstActions } from "./inquirer";
import { FolderAnalysis } from "./utils/project";
import { UpdateCheck } from "./utils/update";

// Fancy ASCII Art Title
const title = `
       ██╗  █████╗ ██╗    ██╗███████╗
       ██║ ██╔══██╗██║    ██║██╔════╝
       ██║ ███████║██║ █╗ ██║███████╗
  ██   ██║ ██╔══██║██║███╗██║╚════██║
  ╚█████╔╝ ██║  ██║╚███╔███╔╝███████║
   ╚════╝  ╚═╝  ╚═╝ ╚══╝╚══╝ ╚══════╝
`;

export const startMenu = async (version: string, { context, messages }: FolderAnalysis, update: UpdateCheck): Promise<void> => {
  console.log(chalk.blueBright.bold(title));
  console.log(
    chalk.greenBright("🌊 Welcome to ") +
    chalk.bold.underline("JAWS Helper") +
    chalk.greenBright(` v${version}! 🚀`)
  );
  messages.forEach(({ ok, text }) => console.log(`${ok ? chalk.green("✔") : chalk.yellow("⚠")} ${text}`));

  if (context.gitRoot && context.projectRoot && context.hasGitUser) {
    console.log(chalk.cyanBright("All systems operational! ✅"));
  } else {
    console.log(chalk.yellowBright("⚠️  Some features are hidden: they need a Git repository with a configured user and/or an npm project"));
  }

  await FirstActions.printInquirer(context, update);
};
