import fs from "node:fs";

interface Config {
    IP: string
    PORT: number
    SECRET_KEY: string
    MAIN_URL: string
    MAIN_SECRET_KEY: string
};

export const config: Config = JSON.parse(fs.readFileSync("config.json", "utf-8"));