import { Worker } from "node:worker_threads";

export function parseDocument(bytes, format) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./parse-worker.mjs", import.meta.url), {
      workerData: { bytes, format },
      resourceLimits: { maxOldGenerationSizeMb: 384, maxYoungGenerationSizeMb: 64 },
    });
    let finished = false;
    const finish = (error, result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      void worker.terminate();
      if (error) reject(error); else resolve(result);
    };
    const timer = setTimeout(() => finish(new Error("文档解析超时，请拆分后上传。")), 45000);
    worker.on("message", (message) => finish(message.error ? new Error(message.error) : undefined, message.result));
    worker.on("error", () => finish(new Error("文档解析失败，请检查文件。")));
    worker.on("exit", (code) => { if (!finished) finish(new Error("文档解析进程异常退出（" + code + "）。")); });
  });
}
