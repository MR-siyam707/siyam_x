
const yts = require("yt-search");
const fs = require("fs");
const path = require("path");
const { downloadVideo } = require("sagor-video-downloader");

const CACHE_DIR = path.join(__dirname, "cache");

function extractApiErrorMessage(err) {
    const raw = err.response?.data;

    if (raw && typeof raw === "object" && !Buffer.isBuffer(raw)) {
        if (raw.error) return raw.error;
        if (raw.message) return raw.message;
    }

    if (raw) {
        try {
            const text = Buffer.isBuffer(raw)
                ? raw.toString("utf-8")
                : String(raw);
            const parsed = JSON.parse(text);

            if (parsed?.error) return parsed.error;
            if (parsed?.message) return parsed.message;
        } catch (_) {}
    }

    return err.message || "Unknown error";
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
        version: "2.2.2",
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
            const videos = search.videos?.slice(0, 5) || [];

            if (!videos.length) {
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
📖 𝐓𝐢𝐭𝐋𝐄: ${infoTitleFallback(videos[0].title)}
⬇️ 𝐃𝐨𝐰𝐧𝐋𝐎𝐚𝐝𝐧𝐠...`
            );

            if (!fs.existsSync(CACHE_DIR)) {
                fs.mkdirSync(CACHE_DIR, { recursive: true });
            }

            let info = null;
            let selectedVideo = null;
            const errors = [];

            // Try up to 5 search results
            for (const video of videos) {
                try {
                    console.log("[VIDEO] Trying:", video.url);

                    const result = await downloadVideo(video.url);

                    if (!result?.filePath || !fs.existsSync(result.filePath)) {
                        throw new Error("Downloader did not return a valid filePath.");
                    }

                    info = result;
                    selectedVideo = video;
                    file = result.filePath;

                    console.log("[VIDEO] Download successful:", video.url);
                    break;

                } catch (err) {
                    errors.push(
                        `${video.url}: ${err.message || err}`
                    );

                    console.error(
                        "[VIDEO RESULT FAILED]:",
                        video.url,
                        err.message || err
                    );
                }
            }

            if (!info || !file) {
                throw new Error(
                    "All 5 search results failed. Last error: " +
                    (errors[errors.length - 1] || "Unknown downloader error")
                );
            }

            const stats = fs.statSync(file);

            if (stats.size < 1024) {
                throw new Error("Downloaded file too small or corrupted.");
            }

            const title = info.title || selectedVideo.title || "Unknown";
            const duration =
                selectedVideo.timestamp ||
                selectedVideo.duration?.timestamp ||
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
                    if (err) {
                        console.error("[VIDEO CLEANUP ERROR]:", err);
                    }
                });
            }
        }
    }
};

function infoTitleFallback(title) {
    return title || "Loading...";
}
