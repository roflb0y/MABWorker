import axios from "axios";
import { Agent } from "http";
import { fileFromPath } from 'formdata-node/file-from-path';

import * as curProcesses from "../utils/curProcesses";
import { config } from "../config";
import * as log from "../utils/logger";
import { ResultRequestData } from "./interface";
import { deleteFiles } from "../utils/utils";

axios.defaults.httpAgent = new Agent({ keepAlive: false })

export async function sendResults(data: ResultRequestData) {
    const form: any = new FormData()
    form.append("secret", config.MAIN_SECRET_KEY);
    for await (const file of data.processedFiles) {
        form.append("files[]", await fileFromPath("files/" + file.filename), file.filename);
    }
    for (let i = 0; i < data.processedFiles.length; i++) {
        form.append(`processedFiles[${i}][filename]`, data.processedFiles[i].filename);
        form.append(`processedFiles[${i}][time]`, data.processedFiles[i].time.toString());
    }
    form.append("serverId", data.serverId);
    form.append("channelId", data.channelId);
    form.append("messageId", data.messageId);

    await axios.post(config.MAIN_URL + "/sendResult", form, 
        { 
            headers: 
                { 
                    "Content-Type": "multipart/form-data"
                },
            timeout: 10000
        }
    );
    deleteFiles(data.processedFiles.map((f) => "files/" + f.filename));

    log.info(`messageId: ${data.messageId} | Sussessfully sent back ${data.processedFiles.length} file(s)`);
}

export async function updateStats() {
    await axios.post(config.MAIN_URL + "/updateStats", {
        secret: config.MAIN_SECRET_KEY,
        ip: config.IP,
        port: config.PORT,
        curProcesses: curProcesses.get()
    }, {
        headers: { 
            "Content-Type":"application/json" 
        }
    });
}