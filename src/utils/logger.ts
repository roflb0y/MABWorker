import chalk from "chalk";
import { getLogDate } from "./utils";

export function info(message: any) {
    console.log(chalk.greenBright(`[${getLogDate()}] INFO: ${message}`));
}

export function process(message: any) {
    console.log(chalk.magentaBright(`[${getLogDate()}] PROCESS: ${message}`));
}

export function error(message: any) {
    console.log(chalk.redBright(`[${getLogDate()}] ERROR: ${message}`));
}

export function db(message: any) {
    console.log(chalk.yellowBright(`[${getLogDate()}] DATABASE: ${message}`));
}
