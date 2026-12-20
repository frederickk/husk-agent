import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
/** The config folder is read from XDG_CONFIG_HOME once, when the store is made. */
export function createStore(identity) {
    const configDir = path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), identity.name);
    return {
        configDir,
        async readJson(file) {
            try {
                return JSON.parse(await fs.readFile(path.join(configDir, file), 'utf8'));
            }
            catch (error) {
                if (error.code === 'ENOENT')
                    return undefined;
                throw error;
            }
        },
        async writeJson(file, value) {
            await fs.mkdir(configDir, { recursive: true, mode: 0o700 });
            const target = path.join(configDir, file);
            const temp = `${target}.${process.pid}.tmp`;
            await fs.writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, {
                mode: 0o600,
            });
            await fs.rename(temp, target);
        },
    };
}
