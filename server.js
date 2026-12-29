const express = require("express");
const cors = require("cors");
const multer = require("multer");
const AdmZip = require("adm-zip");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const UPLOADS = path.join(ROOT, "uploads");
const HOSTED = path.join(ROOT, "hosted-sites");
const DATABASE = path.join(ROOT, "sites.json");

const FRONTEND_URL = "https://bhuvanaarumugam-07.github.io";

app.use(cors({
    origin: FRONTEND_URL,
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
}));

app.use(express.json());

[PUBLIC, UPLOADS, HOSTED].forEach(dir => {
    fs.mkdirSync(dir, { recursive: true });
});

app.use(express.static(PUBLIC));

function getSites() {
    try {
        return JSON.parse(fs.readFileSync(DATABASE, "utf8"));
    } catch {
        return [];
    }
}

function saveSites(sites) {
    fs.writeFileSync(
        DATABASE,
        JSON.stringify(sites, null, 2)
    );
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOADS);
    },
    filename: (req, file, cb) => {
        cb(null, crypto.randomUUID() + ".zip");
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (path.extname(file.originalname).toLowerCase() !== ".zip") {
            return cb(new Error("Only ZIP files are allowed"));
        }
        cb(null, true);
    }
});

app.get("/", (req, res) => {
    res.json({
        message: "Static Website Hosting Backend is running",
        status: "OK"
    });
});

app.get("/api/sites", (req, res) => {
    res.json(getSites());
});

app.post("/api/upload", upload.single("website"), (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            error: "Please select a ZIP file"
        });
    }

    const zipPath = req.file.path;
    const id = crypto.randomUUID().slice(0, 12);
    const folder = path.join(HOSTED, id);

    try {
        const zip = new AdmZip(zipPath);
        const entries = zip.getEntries();

        if (entries.length > 500) {
            throw new Error("ZIP contains too many files");
        }

        fs.mkdirSync(folder, { recursive: true });

        let totalSize = 0;

        for (const entry of entries) {
            const name = entry.entryName.replace(/\\/g, "/");

            if (
                name.startsWith("/") ||
                name.split("/").includes("..") ||
                name.includes("\0") ||
                /^[a-zA-Z]:/.test(name)
            ) {
                throw new Error("Invalid ZIP file path");
            }

            if (entry.isDirectory) continue;

            if (/\.zip$/i.test(name)) {
                throw new Error("Nested ZIP files are not allowed");
            }

            totalSize += entry.header.size;

            if (totalSize > 20 * 1024 * 1024) {
                throw new Error("Website exceeds the allowed size");
            }

            const destination = path.resolve(folder, name);

            if (!destination.startsWith(folder + path.sep)) {
                throw new Error("Invalid file path");
            }

            fs.mkdirSync(path.dirname(destination), {
                recursive: true
            });

            fs.writeFileSync(destination, entry.getData());
        }

        if (!fs.existsSync(path.join(folder, "index.html"))) {
            throw new Error("index.html is missing from the ZIP root");
        }

        const sites = getSites();

        const site = {
            id: id,
            name: path.basename(req.file.originalname, ".zip"),
            url: `${req.protocol}://${req.get("host")}/sites/${id}/`,
            createdAt: new Date().toISOString()
        };

        sites.unshift(site);
        saveSites(sites);

        res.status(201).json({
            message: "Website hosted successfully",
            site: site
        });

    } catch (error) {
        fs.rmSync(folder, {
            recursive: true,
            force: true
        });

        res.status(400).json({
            error: error.message || "ZIP upload failed"
        });

    } finally {
        fs.rmSync(zipPath, { force: true });
    }
});

app.delete("/api/sites/:id", (req, res) => {
    const sites = getSites();
    const site = sites.find(item => item.id === req.params.id);

    if (!site) {
        return res.status(404).json({
            error: "Website not found"
        });
    }

    fs.rmSync(path.join(HOSTED, site.id), {
        recursive: true,
        force: true
    });

    saveSites(sites.filter(item => item.id !== site.id));

    res.json({
        message: "Website deleted successfully"
    });
});

app.use("/sites/:id", (req, res, next) => {
    const site = getSites().find(item => item.id === req.params.id);

    if (!site) {
        return res.status(404).send("Website not found");
    }

    express.static(path.join(HOSTED, site.id), {
        index: "index.html",
        dotfiles: "deny"
    })(req, res, next);
});

app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.status || 400).json({
        error: err.message || "Something went wrong"
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});