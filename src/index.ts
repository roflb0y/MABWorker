import axios from "axios";
import Koa from "koa";
import Router from "koa-router";
import bodyParser from "koa-body";
import { Agent } from "http";

import { config } from "./config";
import * as log from "./utils/logger";
import { RequestProcessData } from "./service/interface";
import * as converter from "./service/processVideo";
import * as network from "./service/network";
import * as curProcesses from "./utils/curProcesses";

axios.defaults.httpAgent = new Agent({ keepAlive: false })

process.on("uncaughtException", (err) => log.error(err));
process.on("unhandledRejection", (err) => log.error(err));

const args = require("args-parser")(process.argv);

const app = new Koa();
const router = new Router();

router.post("/ping", bodyParser(), (ctx) => {
    log.info(`/ping from ${ctx.ip}`);
    ctx.response.status = ctx.request.body.secret === config.SECRET_KEY ? 200 : 403;
});

router.post("/process", bodyParser({
    formidable: { 
        uploadDir: "./files", 
        filename: (name, ext, part, form) => name + ext,
        keepExtensions: true
    },
    multipart: true,
    urlencoded: true
}), 
async (ctx) => {
    try {
        const data = ctx.request.body as RequestProcessData;
        if (data.secret !== config.SECRET_KEY || !ctx.request.files) {
            return ctx.response.status = 400;
        }

        const filesLen = Array.isArray(ctx.request.files["files[]"]) ? ctx.request.files["files[]"].length : 1;
        log.process(`Got ${filesLen} files. Processing...`);

        data.isSubscriber = (data.isSubscriber.toString()) === "true";

        curProcesses.add(filesLen);
        await network.updateStats();

        const processedFiles = await converter.processVideos(data);

        log.info("Processed. Sending back results...");
        await network.sendResults(
            { 
                processedFiles: processedFiles,
                serverId: data.serverId,
                channelId: data.channelId,
                messageId: data.messageId
            }
        )

        console.log(processedFiles.map(file => file.filename));
        ctx.response.body = { files: processedFiles.map(file => file.filename) };
    } catch (e) {
        log.error(e);
        return ctx.response.status = 500;
    }
});

async function sendInbound(): Promise<boolean> {
    log.info("Sending inbound request...");

    axios.post(config.MAIN_URL + "/inbound", { 
        secret: config.MAIN_SECRET_KEY, 
        ip: config.IP,
        port: config.PORT,
        self_secret: config.SECRET_KEY
    })
    .then((res) => { log.info("Successfully inbounded to main server"); return true; })
    .catch((err) => { 
        if (err.status === 304) {
            log.info("Worker already inbounded");
            return true;
        }
        else {
            log.error("inbound failed...")
            log.error(err);
            return false;
        }
    });
    return false;
};

app.use(router.routes());
app.use(router.allowedMethods());

const p = args.port ? Number(args.port) : config.PORT

app.listen(p, () => {
    log.info(`Listening on port ${p}`);
    
    sendInbound();
});