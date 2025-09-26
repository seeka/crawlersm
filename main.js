const { app, BrowserWindow } = require("electron");
const path = require("path");
const express = require("express");
const { ipcController } = require("./src/ipcController");

let mainWindow;

app.on("ready", () => {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, "src", "renderer.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Mini serveur Express pour rendre EJS
  const server = express();
  server.set("view engine", "ejs");
  server.set("views", path.join(__dirname, "src", "views"));

  server.get("/", (req, res) => res.render("index"));
  server.listen(3855, () => mainWindow.loadURL("http://localhost:3855"));
});

ipcController();