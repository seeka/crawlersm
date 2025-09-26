const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  chooseFolder: () => ipcRenderer.invoke("choose-folder"),
  startCrawl: (url, folder) =>
    ipcRenderer.invoke("start-crawl", { url, folder }),
  pauseCrawl: () => ipcRenderer.invoke("pause-crawl"),
  resumeCrawl: () => ipcRenderer.invoke("resume-crawl"),
  stopCrawl: () => ipcRenderer.invoke("stop-crawl"),
  onLog: (cb) => {
    ipcRenderer.on("crawl-log", (_event, msg) => cb(msg));
  },
});
