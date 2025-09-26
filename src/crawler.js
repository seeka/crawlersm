const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs/promises");
const path = require("path");
const https = require("https");
const controller = require("./crawlController");

// Construction de l’arborescence
async function buildLinkTree(url, baseUrl, visited = new Set(), logFn = () => {}) {
  if (controller.isStopped()) return null;
  await controller.waitIfPaused();

  if (visited.has(url)) return null;
  visited.add(url);

  try {
    logFn(`🔍 Processing: ${url}`);
    const agent = new https.Agent({ rejectUnauthorized: false });
    const response = await axios.get(url, { httpsAgent: agent });
    const $ = cheerio.load(response.data);

    const node = {
      url: decodeURIComponent(
        url === baseUrl
          ? url.replace(/https?:\/\//, "").replace(/\/$/, "")
          : url.replace(baseUrl, "").replace(/\/$/, "")
      ),
      children: []
    };

    $("a[href]").each((_, element) => {
      const parentTag = $(element).closest("th").length;
      const linkText = $(element).text().trim();
      const href = $(element).attr("href");
      const absoluteLink = href && new URL(href, url).toString();

      if (absoluteLink && !parentTag && linkText !== "Parent Directory") {
        node.children.push(absoluteLink);
      }
    });

    for (let i = 0; i < node.children.length; i++) {
      const childLink = node.children[i];
      if (
        childLink.match(
          /\.(jpg|jpeg|png|gif|webp|bmp|svg|pdf|docx?|xlsx?|pptx?|epub|mobi|rar|avi|prc|opf|nfo|mkv)$/i
        )
      ) {
        node.children[i] = childLink;
      } else {
        const childNode = await buildLinkTree(childLink, baseUrl, visited, logFn);
        if (childNode) {
          childNode.url = decodeURIComponent(
            childLink.replace(baseUrl, "").split("/").filter(Boolean).pop()
          );
          node.children[i] = childNode;
        }
      }
    }

    return node;
  } catch (error) {
    logFn(`❌ Failed to process ${url}: ${error.message}`);
    return null;
  }
}

// Télécharger un fichier
async function downloadFile(fileUrl, outputDir, logFn = () => {}) {
  try {
    const fileName = path.basename(new URL(fileUrl).pathname);
    const outputPath = path.join(outputDir, decodeURIComponent(fileName));

    const agent = new https.Agent({ rejectUnauthorized: false });
    const response = await axios.get(fileUrl, {
      responseType: "stream",
      httpsAgent: agent
    });

    await fs.mkdir(outputDir, { recursive: true });

    const writer = response.data.pipe(require("fs").createWriteStream(outputPath));
    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    logFn(`✅ Downloaded: ${outputPath}`);
  } catch (error) {
    logFn(`❌ Failed to download ${fileUrl}: ${error.message}`);
  }
}

async function downloadFilesFromTree(tree, baseDir, logFn = () => {}) {
  if (controller.isStopped()) return;

  await controller.waitIfPaused();

  if (typeof tree === "string") {
    await downloadFile(tree, baseDir, logFn);
  } else if (tree.children && tree.children.length > 0) {
    const currentDir = path.join(baseDir, tree.url);
    for (const child of tree.children) {
      if (controller.isStopped()) return;
      await controller.waitIfPaused();
      await downloadFilesFromTree(child, currentDir, logFn);
    }
  }
}

module.exports = { buildLinkTree, downloadFilesFromTree };
