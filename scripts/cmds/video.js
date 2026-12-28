
const yts = require("yt-search");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");
const { downloadVideo } = require("sagor-video-downloader");

const execFileAsync = promisify(execFile);
const CACHE_DIR = path.join(__dirname, "cache");

function extractApiErrorMessage(err) {
    const raw = err.response?.data;

    if (raw && typeof raw === "object" && !Buffer.isBuffer(raw)) {
        if (raw.error) return raw.error;
        if (raw.message) return raw.message;
    }

    return err.message || "Unknown error";
}

function tempFilePath() {
    if (!fs.existsSync(CACHE_DIR)) {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
    }

    return path.join(
        CACHE_DIR,
        `video_${Date.now()}_${Math.floor(Math.random() * 1e6)}.mp4`
    );
}

async function downloadWithYtDlp(url) {
    const file = tempFilePath();

    try {
        await execFileAsync(
            "yt-dlp",
            [
                "--no-playlist",
                "--no-warnings",
                "--no-progress",
                "-f",
                "best[ext=mp4]/best",
                "--merge-output-format",
                "mp4",
                "-o",
                file,
                url
            ],
            { timeout: 300000, maxBuffer: 10 * 1024 * 1024 }
        );

        if (!fs.existsSync(file) || fs.statSync(file).size < 1024) {
            throw new Error("yt-dlp returned an invalid video file.");
        }

        return file;
    } catch (err) {
        if (fs.existsSync(file)) fs.unlinkSync(file);
        throw err;
    }
}

async function downloadWithFallback(url) {
    const errors = [];

    try {
        const file = await downloadWithYtDlp(url);
        return { filePath: file, title: null };
    } catch (err) {
        errors.push(`yt-dlp: ${err.message}`);
        console.error("[YT-DLP FAILED]", err.message);
    }

    try {
        const result = await downloadVideo(url);

        if (result?.filePath && fs.existsSync(result.filePath)) {
            if (fs.statSync(result.filePath).size >= 1024) {
                return result;
            }
        }

        throw new Error("Fallback downloader returned no valid file.");
    } catch (err) {
        errors.push(`sagor-video-downloader: ${err.message}`);
        console.error("[SAGOR DOWNLOADER FAILED]", err.message);
    }

    throw new Error(errors.join(" | "));
}

async function sendWithRetry(message, msg, retries = 2) {
    for (let i = 0; i <= retries; i++) {
        try {
            return await message.reply(msg);
        } catch (err) {
            const is408 =
                err?.error === 408 ||
                String(err?.message || err).includes("408");

            if (is408 && i < retries) {
                await new Promise(r => setTimeout(r, 2000));
                continue;
            }

            throw err;
        }
    }
}

module.exports = {
    config: {
        name: "video",
        aliases: ["videos", "ytvideo"],
        version: "2.2.3",
        author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        countDown: 5,
        role: 0,
        shortDescription: { en: "Search and download a YouTube video" },
        longDescription: {
            en: "Search and download the top matching YouTube video automatically."
        },
        category: "media",
        guide: { en: "{pn} <video name>" }
    },

    onStart: async function ({ message, args, event, api }) {
        const query = args.join(" ");

        if (!query) {
            api.setMessageReaction("❌", event.messageID);
            return message.reply(`❌ Please provide a video name.\n📌 Example: video Let Me Love You`);
        }

        api.setMessageReaction("🔍", event.messageID);

        let tempMsg = null;
        let file = null;

        try {
            tempMsg = await message.reply(
                `🔍 𝐒𝐄𝐀𝐑 𝐂𝐇𝐢𝐍𝐆
━━━━━━━━━━━━━━━
📌 𝐐𝐍𝐄𝐑𝐘: ${query}
⏳ 𝐏𝐋𝐄𝐀𝐒𝐄 𝐖𝐀𝐢𝐓...`
            );

            const search = await yts(query);
            const video = search.videos?.[0];

            if (!video) {
                if (tempMsg?.messageID) {
                    await api.unsendMessage(tempMsg.messageID).catch(() => {});
                }

                api.setMessageReaction("❌", event.messageID);

                return message.reply(
                    `❌ 𝐅𝐀𝐈𝐋𝐄𝐃
━━━━━━━━━━━━━━━
𝐍𝐎 𝐕𝐈𝐃𝐄𝐎𝐒 𝐅𝐎𝐔𝐍𝐃 𝐅𝐎𝐑 𝐘𝐎𝐔𝐑 𝐐𝐔𝐄𝐑𝐘.`
                );
            }

            if (tempMsg?.messageID) {
                await api.unsendMessage(tempMsg.messageID).catch(() => {});
            }

            api.setMessageReaction("⏳", event.messageID);

            tempMsg = await message.reply(
                `🎬 𝐕𝐈𝐃𝐄𝐎 𝐅𝐎𝐔𝐍𝐃
━━━━━━━━━━━━━━━
📖 𝐓𝐢𝐭𝐋𝐄: ${infoTitleFallback(video.title)}
⬇️ 𝐃𝐨𝐰𝐧𝐋𝐎𝐚𝐝𝐧𝐠...`
            );

            const info = await downloadWithFallback(video.url);
            file = info.filePath;

            if (!file || !fs.existsSync(file)) {
                throw new Error("Downloaded video file not found.");
            }

            const stats = fs.statSync(file);

            if (stats.size < 1024) {
                throw new Error("Downloaded video file too small or corrupted.");
            }

            const title = info.title || video.title || "Unknown";
            const duration =
                video.timestamp ||
                video.duration?.timestamp ||
                "N/A";

            await sendWithRetry(message, {
                body:
                    `━━━━━━━━━━━━━━━━━━\n` +
                    `🎬 𝐕𝐈𝐃𝐄𝐎 𝐑𝐄𝐀𝐃𝐘 𝐕𝐈𝐃𝐄𝐎\n` +
                    `━━━━━━━━━━━━━━━━━━\n` +
                    `📖 𝐓𝐢𝐭𝐋𝐄: ${title}\n` +
                    `⏱ 𝐃𝐔𝐑𝐀𝐓𝐈𝐎𝐍: ${duration}\n` +
                    `🖌️ 𝐁𝐘: 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍\n` +
                    `━━━━━━━━━━━━━━━━━━`,
                attachment: fs.createReadStream(file)
            });

            if (tempMsg?.messageID) {
                await api.unsendMessage(tempMsg.messageID).catch(() => {});
            }

            api.setMessageReaction("✅", event.messageID);

        } catch (e) {
            if (tempMsg?.messageID) {
                await api.unsendMessage(tempMsg.messageID).catch(() => {});
            }

            console.error(
                "[VIDEO COMMAND ERROR]:",
                e?.response?.data || e.message || e
            );

            api.setMessageReaction("❌", event.messageID);

            message.reply(
                `❌ 𝐅𝐀𝐈𝐋𝐄𝐃
━━━━━━━━━━━━━━━
𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐅𝐀𝐈𝐋𝐄𝐃: ${extractApiErrorMessage(e)}`
            );

        } finally {
            if (file && fs.existsSync(file)) {
                fs.unlink(file, err => {
                    if (err) console.error("[VIDEO CLEANUP ERROR]:", err);
                });
            }
        }
    }
};

function infoTitleFallback(title) {
    return title || "Loading...";
}
