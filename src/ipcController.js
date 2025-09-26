const { ipcMain, dialog } = require("electron");
const { buildLinkTree, downloadFilesFromTree } = require("./crawler");
const crawlController = require("./crawlController");
const fs = require("fs/promises");
const path = require("path");

function ipcController() {
    console.log("IPC CONTROLLER")
  // IPC : sélection dossier
  ipcMain.handle("choose-folder", async () => {
    console.log("CHOOSE FOLDER")
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory"],
    });
    return result.filePaths[0];
  });

  // IPC : lancer le crawler
  ipcMain.handle("start-crawl", async (event, { url, folder }) => {
    if (!url || !folder) return "⚠️ URL ou dossier manquant";

    try {
      event.sender.send("crawl-log", `🚀 Début du crawl sur ${url}`);

      const baseUrl = new URL(url).origin + "/";
      const linkTree = await buildLinkTree(url, baseUrl, new Set(), (log) =>
        event.sender.send("crawl-log", log)
      );

      console.log(linkTree);

      if (linkTree) {
        await fs.writeFile(
          path.join(folder, "linkTree.json"),
          JSON.stringify(linkTree, null, 2)
        );
        event.sender.send("crawl-log", "📂 linkTree.json sauvegardé.");

        await downloadFilesFromTree(linkTree, folder, (log) =>
          event.sender.send("crawl-log", log)
        );

        event.sender.send("crawl-log", "✅ Crawl terminé !");
      }
    } catch (err) {
      event.sender.send("crawl-log", `❌ Erreur: ${err.message}`);
    }
  });

  ipcMain.handle("pause-crawl", (event) => {
    crawlController.pause();
    event.sender.send("crawl-log", "⏸️ Crawl mis en pause.");
  });

  ipcMain.handle("resume-crawl", (event) => {
    crawlController.resume();
    event.sender.send("crawl-log", "▶️ Crawl repris.");
  });

  ipcMain.handle("stop-crawl", (event) => {
    crawlController.stop();
    event.sender.send("crawl-log", "🛑 Crawl arrêté.");
  });
}

module.exports = { ipcController }
