let curProcesses = 0;

export function add(value: number): void { curProcesses += value };
export function subtract(value: number): void { curProcesses -= value };
export function get(): number { return curProcesses };