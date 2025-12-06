export interface BitrateParams {
    bitrateFree: number
    bitrateSub: number
}

export interface DownloadedFile {
    filename: string
    title: string
    duration: number
}

export interface DownloadedFileBuffer extends DownloadedFile {
    fileBuf: Buffer
}

export interface RequestProcessData {
    secret: string
    filesData: DownloadedFile[]
    serverId: string
    channelId: string
    messageId: string
    bitrateParams: BitrateParams
    isSubscriber: boolean
}

export interface ProcessedFile {
    filename: string
    time: number
}

export interface ProcessFileData {
    file: DownloadedFile
    serverId: string
    channelId: string
    messageId: string
    bitrateParams: BitrateParams
    isSubscriber: boolean
}

export interface ResultRequestData {
    processedFiles: ProcessedFile[]
    serverId: string
    channelId: string
    messageId: string
}