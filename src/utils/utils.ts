import fs from "node:fs";

const DEFAULT_FONTSIZE = 20;
const LENGTH_THRESHOLD = 25;

export function getLogDate() {
    const date = new Date();
    return `${date.toLocaleString()}`;
}

export function getFontsize(str: string): number {
    let fontsize = DEFAULT_FONTSIZE;
    if (str.length <= LENGTH_THRESHOLD) {
        return fontsize;
    }

    const charOverflow = str.length - LENGTH_THRESHOLD;
    fontsize -= Math.floor(charOverflow / 2.5); //400 iq calculations
    return fontsize;
}

export function deleteFiles(files: string[]): void {
    files.forEach((item) => {
        try {
            fs.unlinkSync(item);
        } catch { /* empty */ }
    });
}