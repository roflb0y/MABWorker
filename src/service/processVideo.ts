import ffmpeg, { ffprobe } from "fluent-ffmpeg";
import fs from 'fs';
import { getFontsize } from '../utils/utils';
import * as log from "../utils/logger"
import { BitrateParams, ProcessedFile, ProcessFileData, RequestProcessData } from "./interface";
import * as curProcesses from "../utils/curProcesses";
import * as network from "./network";

async function getAudioBitrate(audioFilename: string, bitrateParams: BitrateParams): Promise<number> {
    return new Promise((resolve) => {
        ffprobe(audioFilename, (err, data) => {
            if (data.streams[0].bit_rate !== "N/A") { resolve(Math.floor(Number(data.streams[0].bit_rate) / 1000)); return; }
            resolve(bitrateParams.bitrateFree);
        })
    })
}

async function processVideo(
    data: ProcessFileData
): Promise<ProcessedFile> {
    const start_time = Date.now();

    const filepath = "files/" + data.file.filename;

    let audioBitrate: number;
    try {
        audioBitrate = await getAudioBitrate(filepath, data.bitrateParams);
    } catch { 
        throw new Error("Audio has no bitrate what");
    }
    
    const convertBitrate = data.isSubscriber ? Math.min(Math.max(audioBitrate, 32), data.bitrateParams.bitrateSub) : Math.min(Math.max(audioBitrate, 32), data.bitrateParams.bitrateFree);
    log.process(`${data.file.title} | Original bitrate ${audioBitrate}k | Converting in ${convertBitrate}k`);

    return new Promise((resolve) => {
        ffmpeg()
            .input("color=size=320x120:rate=1:color=0x000000")
            .inputOptions(["-f lavfi"])
            .addInput(filepath)
            //.videoFilter(`drawtext=fontfile=helvetica_regular.ttf:text='сукаааа':fontsize=14:fontcolor='white'`)
            .videoFilters([
                {
                    filter: 'drawtext',
                    options: {
                        fontfile: "HelveticaRegular.ttf",
                        text : data.file.title,
                        fontsize: getFontsize(data.file.title),
                        fontcolor: 'white',
                        x: '(w-text_w)/2:y=(h-text_h)/2'
                        }
                }
            ])
            .videoCodec("libx264")
            .videoBitrate("1k")
            .audioCodec("aac")

            // limit audio bitrate between 32k and maximum value
            .audioBitrate(`${convertBitrate}k`)
            .outputOptions(['-ar 44100', `-t ${data.file.duration.toString()}`, '-preset ultrafast', '-tune stillimage', '-threads 4'])
            .save(`${filepath}.mp4`)

            .on('error', function(err, stdout, stderr) {
                log.error('error: ' + err.message);
                log.error('stdout: ' + stdout);
                log.error('stderr: ' + stderr);

                curProcesses.subtract(1);
                network.updateStats();
            })
            .on('end', async () => {
                const processTime = (Date.now() - start_time)/1000;
                log.process(`${data.file.title} processed in ${processTime}s`);
                fs.unlinkSync(filepath);
                
                curProcesses.subtract(1);
                await network.updateStats();

                resolve({filename: `${data.file.filename}.mp4`, time: processTime});
            })
    });
};

export async function processVideos(data: RequestProcessData): Promise<ProcessedFile[]> {
    return new Promise(async (resolve) => {
        const workers: Promise<ProcessedFile>[] = [];

        data.filesData.forEach(async (item) => {
            if (item.duration < 3) { item.duration = 3 };

            const processData: ProcessFileData = {
                file: item,
                serverId: data.serverId,
                channelId: data.channelId,
                messageId: data.messageId,
                bitrateParams: data.bitrateParams,
                isSubscriber: data.isSubscriber
            };

            const worker = processVideo(processData);
            workers.push(worker);
        });
        
        Promise.all(workers).then((processedFiles) => resolve(processedFiles));
    });
};