if (typeof process.stderr.clearLine !== "function") process.stderr.clearLine = () => {};
if (typeof process.stderr.cursorTo !== "function") process.stderr.cursorTo = () => {};
if (typeof process.stdout.clearLine !== "function") process.stdout.clearLine = () => {};
if (typeof process.stdout.cursorTo !== "function") process.stdout.cursorTo = () => {};

const axios = require("axios");
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const fs = require("fs-extra");
const path = require("path");

const THEMES = [
  {
    bg1: "#090218", bg2: "#1d0638", bg3: "#0d1b3e",
    frameOuter: "#ff007f", frameInner: "#00f0ff", glow: "#ff007f",
    ring1: "#ff007f", ring2: "#00f0ff", ring3: "#ffd700",
    badgeBg: "#ff007f", badgeText: "#ffffff",
    nameColor: "#ffffff", subColor: "#00f0ff", accent: "#ff4da6"
  },
  {
    bg1: "#1a0308", bg2: "#3b0714", bg3: "#120205",
    frameOuter: "#ff1e42", frameInner: "#ffb703", glow: "#ff1e42",
    ring1: "#ff1e42", ring2: "#ffb703", ring3: "#ffffff",
    badgeBg: "#ff1e42", badgeText: "#ffffff",
    nameColor: "#fff8f0", subColor: "#ffb703", accent: "#ff4d6d"
  },
  {
    bg1: "#02141c", bg2: "#062c3b", bg3: "#031926",
    frameOuter: "#00f5d4", frameInner: "#00bbf9", glow: "#00f5d4",
    ring1: "#00f5d4", ring2: "#00bbf9", ring3: "#fee440",
    badgeBg: "#00bbf9", badgeText: "#02141c",
    nameColor: "#ffffff", subColor: "#00f5d4", accent: "#48cae4"
  },
  {
    bg1: "#140c02", bg2: "#2e1c05", bg3: "#1c1103",
    frameOuter: "#ffd700", frameInner: "#ff8c00", glow: "#ffd700",
    ring1: "#ffd700", ring2: "#ff9e00", ring3: "#ffffff",
    badgeBg: "#ffd700", badgeText: "#140c02",
    nameColor: "#fffdf5", subColor: "#ffd700", accent: "#ffb703"
  },
  {
    bg1: "#0b0321", bg2: "#240a52", bg3: "#140633",
    frameOuter: "#b5179e", frameInner: "#7209b7", glow: "#f72585",
    ring1: "#f72585", ring2: "#4cc9f0", ring3: "#b5179e",
    badgeBg: "#f72585", badgeText: "#ffffff",
    nameColor: "#ffffff", subColor: "#4cc9f0", accent: "#f72585"
  },
  {
    bg1: "#031a0d", bg2: "#08381d", bg3: "#042111",
    frameOuter: "#00ff87", frameInner: "#60efff", glow: "#00ff87",
    ring1: "#00ff87", ring2: "#60efff", ring3: "#ffea00",
    badgeBg: "#00ff87", badgeText: "#031a0d",
    nameColor: "#ffffff", subColor: "#00ff87", accent: "#38b000"
  },
  {
    bg1: "#1f051d", bg2: "#420b3d", bg3: "#1a0418",
    frameOuter: "#ff2a85", frameInner: "#ff85a1", glow: "#ff2a85",
    ring1: "#ff2a85", ring2: "#ffc2d1", ring3: "#ffd166",
    badgeBg: "#ff2a85", badgeText: "#ffffff",
    nameColor: "#ffffff", subColor: "#ffc2d1", accent: "#ff70a6"
  },
  {
    bg1: "#050b24", bg2: "#0d1f59", bg3: "#071138",
    frameOuter: "#3a86ff", frameInner: "#ffbe0b", glow: "#3a86ff",
    ring1: "#3a86ff", ring2: "#ffbe0b", ring3: "#fb5607",
    badgeBg: "#ffbe0b", badgeText: "#050b24",
    nameColor: "#ffffff", subColor: "#8ecae6", accent: "#3a86ff"
  },
  {
    bg1: "#1c0802", bg2: "#401305", bg3: "#240a03",
    frameOuter: "#ff5400", frameInner: "#ffbd00", glow: "#ff5400",
    ring1: "#ff5400", ring2: "#ffbd00", ring3: "#ffffff",
    badgeBg: "#ff5400", badgeText: "#ffffff",
    nameColor: "#fff8f0", subColor: "#ffbd00", accent: "#ff6d00"
  },
  {
    bg1: "#081414", bg2: "#112e2e", bg3: "#091c1c",
    frameOuter: "#2ec4b6", frameInner: "#ff9f1c", glow: "#2ec4b6",
    ring1: "#2ec4b6", ring2: "#ff9f1c", ring3: "#cbf3f0",
    badgeBg: "#ff9f1c", badgeText: "#081414",
    nameColor: "#ffffff", subColor: "#2ec4b6", accent: "#cbf3f0"
  },
  {
    bg1: "#140524", bg2: "#2e0c52", bg3: "#18062b",
    frameOuter: "#e0aaff", frameInner: "#ff006e", glow: "#c77dff",
    ring1: "#ff006e", ring2: "#e0aaff", ring3: "#00f5d4",
    badgeBg: "#ff006e", badgeText: "#ffffff",
    nameColor: "#ffffff", subColor: "#e0aaff", accent: "#c77dff"
  },
  {
    bg1: "#0a0a0f", bg2: "#1c1c2b", bg3: "#0f0f17",
    frameOuter: "#ff2a6d", frameInner: "#05d9e8", glow: "#05d9e8",
    ring1: "#05d9e8", ring2: "#ff2a6d", ring3: "#f9c80e",
    badgeBg: "#05d9e8", badgeText: "#0a0a0f",
    nameColor: "#ffffff", subColor: "#05d9e8", accent: "#ff2a6d"
  }
];

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawHeart(ctx, cx, cy, size, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(cx, cy + topCurveHeight);
  ctx.bezierCurveTo(cx, cy, cx - size / 2, cy, cx - size / 2, cy + topCurveHeight);
  ctx.bezierCurveTo(cx - size / 2, cy + (size + topCurveHeight) / 2, cx, cy + (size + topCurveHeight) / 1.4, cx, cy + size);
  ctx.bezierCurveTo(cx, cy + (size + topCurveHeight) / 1.4, cx + size / 2, cy + (size + topCurveHeight) / 2, cx + size / 2, cy + topCurveHeight);
  ctx.bezierCurveTo(cx + size / 2, cy, cx, cy, cx, cy + topCurveHeight);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  let rot = (Math.PI / 2) * 3;
  let x = cx;
  let y = cy;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;
    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawCallIcon(ctx, cx, cy, radius, bg, iconColor) {
  ctx.save();
  ctx.shadowColor = bg;
  ctx.shadowBlur = 18;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = iconColor;
  ctx.translate(cx, cy);
  ctx.rotate(-0.4);
  ctx.beginPath();
  ctx.roundRect(-14, -7, 28, 14, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-11, 5, 6, 0, Math.PI * 2);
  ctx.arc(11, 5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fitText(ctx, text, maxWidth, startSize, fontWeight = "bold") {
  let fontSize = startSize;
  while (fontSize > 20) {
    ctx.font = `${fontWeight} ${fontSize}px sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    fontSize -= 2;
  }
  return fontSize;
}

async function fetchAvatar(uid) {
  const urls = [
    `https://graph.facebook.com/${uid}/picture?width=720&height=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`,
    `https://graph.facebook.com/${uid}/picture?type=large&width=720&height=720`
  ];
  for (const url of urls) {
    try {
      const res = await axios.get(url, { responseType: "arraybuffer", timeout: 10000 });
      if (res.data && res.data.byteLength > 500) {
        return await loadImage(Buffer.from(res.data));
      }
    } catch (e) {}
  }
  return null;
}

async function generateCallCard({ userName, groupName, uid, designIndex }) {
  const theme = THEMES[designIndex % THEMES.length];
  const width = 920;
  const height = 430;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.bg1);
  bgGrad.addColorStop(0.5, theme.bg2);
  bgGrad.addColorStop(1, theme.bg3);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  const radial1 = ctx.createRadialGradient(215, 215, 20, 215, 215, 260);
  radial1.addColorStop(0, theme.glow + "55");
  radial1.addColorStop(1, "transparent");
  ctx.fillStyle = radial1;
  ctx.fillRect(0, 0, width, height);

  const radial2 = ctx.createRadialGradient(760, 120, 10, 760, 120, 220);
  radial2.addColorStop(0, theme.ring2 + "33");
  radial2.addColorStop(1, "transparent");
  ctx.fillStyle = radial2;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = theme.accent + "18";
  ctx.lineWidth = 2;
  for (let i = -height; i < width; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + height, height);
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < 18; i++) {
    const px = 40 + ((i * 197 + designIndex * 53) % (width - 80));
    const py = 35 + ((i * 131 + designIndex * 29) % (height - 70));
    if (i % 2 === 0) {
      drawHeart(ctx, px, py, 14 + (i % 10), theme.accent, 0.22);
    } else {
      drawStar(ctx, px, py, 5, 9, 4, theme.ring2, 0.28);
    }
  }

  ctx.save();
  ctx.shadowColor = theme.glow;
  ctx.shadowBlur = 28;
  ctx.lineWidth = 14;
  const outerGrad = ctx.createLinearGradient(0, 0, width, height);
  outerGrad.addColorStop(0, theme.frameOuter);
  outerGrad.addColorStop(0.5, theme.frameInner);
  outerGrad.addColorStop(1, theme.frameOuter);
  ctx.strokeStyle = outerGrad;
  drawRoundedRect(ctx, 16, 16, width - 32, height - 32, 34);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = theme.ring3 + "aa";
  drawRoundedRect(ctx, 30, 30, width - 60, height - 60, 24);
  ctx.stroke();
  ctx.restore();

  const corners = [
    [48, 48],
    [width - 48, 48],
    [48, height - 48],
    [width - 48, height - 48]
  ];
  for (const [cx, cy] of corners) {
    drawHeart(ctx, cx, cy - 10, 20, theme.frameOuter, 0.9);
  }

  const avX = 210;
  const avY = 215;
  const avR = 112;

  ctx.save();
  ctx.shadowColor = theme.ring1;
  ctx.shadowBlur = 35;
  ctx.strokeStyle = theme.ring1;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(avX, avY, avR + 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = theme.ring2;
  ctx.lineWidth = 7;
  ctx.setLineDash([28, 14, 8, 14]);
  ctx.beginPath();
  ctx.arc(avX, avY, avR + 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const orbitDots = 12;
  for (let i = 0; i < orbitDots; i++) {
    const angle = (Math.PI * 2 * i) / orbitDots + designIndex * 0.25;
    const ox = avX + Math.cos(angle) * (avR + 28);
    const oy = avY + Math.sin(angle) * (avR + 28);
    if (i % 3 === 0) {
      drawHeart(ctx, ox, oy - 7, 15, theme.ring3, 0.95);
    } else {
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? theme.ring2 : theme.ring3;
      ctx.shadowColor = theme.ring2;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.fillStyle = theme.bg1;
  ctx.beginPath();
  ctx.arc(avX, avY, avR + 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.clip();

  const avatar = await fetchAvatar(uid);
  if (avatar) {
    ctx.drawImage(avatar, avX - avR, avY - avR, avR * 2, avR * 2);
  } else {
    const fallbackGrad = ctx.createLinearGradient(avX - avR, avY - avR, avX + avR, avY + avR);
    fallbackGrad.addColorStop(0, theme.frameOuter);
    fallbackGrad.addColorStop(1, theme.frameInner);
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 88px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((userName || "U").charAt(0).toUpperCase(), avX, avY + 4);
  }
  ctx.restore();

  ctx.save();
  ctx.lineWidth = 6;
  ctx.strokeStyle = theme.ring3;
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawCallIcon(ctx, avX + 82, avY + 82, 26, theme.badgeBg, theme.badgeText);

  const rightX = 375;
  const maxTextW = width - rightX - 65;

  ctx.save();
  ctx.shadowColor = theme.badgeBg;
  ctx.shadowBlur = 16;
  ctx.fillStyle = theme.badgeBg;
  drawRoundedRect(ctx, rightX, 68, 295, 44, 22);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = theme.badgeText;
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LIVE GROUP CALL JOINED", rightX + 147.5, 91);

  const safeName = userName || "Facebook User";
  const nameFontSize = fitText(ctx, safeName, maxTextW, 46, "bold");
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = theme.glow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = theme.nameColor;
  ctx.font = `bold ${nameFontSize}px sans-serif`;
  ctx.fillText(safeName, rightX, 182);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = theme.subColor;
  ctx.font = "bold 23px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("কলে জয়েন করেছেন • ACTIVE ON CALL", rightX, 224);
  ctx.restore();

  ctx.save();
  const barGrad = ctx.createLinearGradient(rightX, 0, rightX + maxTextW, 0);
  barGrad.addColorStop(0, theme.frameOuter);
  barGrad.addColorStop(0.5, theme.frameInner);
  barGrad.addColorStop(1, "transparent");
  ctx.fillStyle = barGrad;
  drawRoundedRect(ctx, rightX, 246, maxTextW, 6, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.strokeStyle = theme.frameInner + "88";
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, rightX, 272, maxTextW, 62, 16);
  ctx.fill();
  ctx.stroke();

  const safeGroup = groupName && groupName.length > 28 ? groupName.slice(0, 28) + "..." : (groupName || "Messenger Group");
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`GROUP: ${safeGroup}`, rightX + 18, 303);
  ctx.restore();

  const waveHeights = [14, 26, 36, 20, 40, 28, 16, 34, 24, 14];
  for (let i = 0; i < waveHeights.length; i++) {
    const wh = waveHeights[i];
    const wx = rightX + i * 16;
    const wy = 365 - wh / 2;
    ctx.fillStyle = i % 2 === 0 ? theme.frameOuter : theme.frameInner;
    drawRoundedRect(ctx, wx, wy, 8, wh, 4);
    ctx.fill();
  }

  ctx.save();
  ctx.fillStyle = theme.ring3;
  ctx.font = "bold 19px sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const now = new Date().toLocaleTimeString("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
  ctx.fillText(`THEME #${(designIndex % THEMES.length) + 1}  •  ${now}`, width - 62, 365);
  ctx.restore();

  return canvas.toBuffer("image/png");
}

let themeCounter = 0;

module.exports = {
  config: {
    name: "callcard",
    aliases: ["sat"],
    version: "2.1",
    author: "𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍",
    countDown: 3,
    role: 0,
    shortDescription: {
      en: "Auto & manual bold frame group call join card",
      bn: "গ্রুপ কলে জয়েন করলে অটো ও ম্যানুয়াল মোটা ফ্রেমের কল কার্ড"
    },
    longDescription: {
      en: "Generates a bold, glowing call join card with real Facebook profile picture and name across 12 unique themes whenever someone joins a Messenger group call.",
      bn: "মেসেঞ্জার গ্রুপ কলে কেউ জয়েন করলে ১২টি আলাদা রঙিন ও মোটা ফ্রেমের ডিজাইনে রিয়েল ফেসবুক নাম ও প্রোফাইল পিকসহ কল কার্ড তৈরি করে।"
    },
    category: "group",
    guide: {
      en: "{pn} [on/off/test]",
      bn: "{pn} [on/off/test]"
    }
  },

  onStart: async function ({ message, event, args, threadsData, usersData }) {
    const { threadID, senderID } = event;
    const action = (args[0] || "").toLowerCase();

    if (action === "off" || action === "disable") {
      await threadsData.set(threadID, false, "settings.callCardEnabled");
      return message.reply("গ্রুপ কল কার্ড অটো নোটিফিকেশন বন্ধ করা হয়েছে।");
    }

    if (action === "on" || action === "enable") {
      await threadsData.set(threadID, true, "settings.callCardEnabled");
      return message.reply("গ্রুপ কল কার্ড অটো নোটিফিকেশন চালু করা হয়েছে।");
    }

    const userInfo = await usersData.get(senderID).catch(() => null);
    const threadInfo = await threadsData.get(threadID).catch(() => null);
    const userName = userInfo?.name || "Facebook User";
    const groupName = threadInfo?.threadName || "Messenger Group";

    const currentDesign = themeCounter++;
    const imgBuffer = await generateCallCard({
      userName,
      groupName,
      uid: senderID,
      designIndex: currentDesign
    });

    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);
    const imgPath = path.join(cacheDir, `callcard_${senderID}_${Date.now()}.png`);
    await fs.writeFile(imgPath, imgBuffer);

    return message.reply(
      {
        body: `📞 𝐆𝐑𝐎𝐔𝐏 𝐂𝐀𝐋𝐋 𝐉𝐎𝐈𝐍𝐄𝐃\n━━━━━━━━━━━━━━━━━━\n👤 𝐍𝐚𝐦𝐞: ${userName}\n🎨 𝐃𝐞𝐬𝐢𝐠𝐧: #${(currentDesign % THEMES.length) + 1}/12`,
        attachment: fs.createReadStream(imgPath)
      },
      () => fs.remove(imgPath).catch(() => {})
    );
  },

  onEvent: async function ({ event, message, threadsData, usersData, api }) {
    const { threadID, logMessageType, logMessageData, author } = event;
    if (!logMessageType) return;

    const isCallJoin =
      logMessageType === "log:video-call" ||
      logMessageType === "log:call" ||
      (logMessageData && (logMessageData.event === "group_call_started" || logMessageData.joining_user));

    if (!isCallJoin) return;

    const enabled = await threadsData.get(threadID, "settings.callCardEnabled");
    if (enabled === false) return;

    const targetUID =
      logMessageData?.joining_user ||
      logMessageData?.caller_id ||
      logMessageData?.participant_id ||
      author;

    if (!targetUID) return;

    let userName = "";
    try {
      const uData = await usersData.get(targetUID);
      userName = uData?.name || "";
    } catch (e) {}

    if (!userName) {
      try {
        const info = await api.getUserInfo(targetUID);
        userName = info?.[targetUID]?.name || "Facebook User";
      } catch (e) {
        userName = "Facebook User";
      }
    }

    let groupName = "Messenger Group";
    try {
      const tData = await threadsData.get(threadID);
      groupName = tData?.threadName || "Messenger Group";
    } catch (e) {}

    const currentDesign = themeCounter++;
    const imgBuffer = await generateCallCard({
      userName,
      groupName,
      uid: targetUID,
      designIndex: currentDesign
    });

    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);
    const imgPath = path.join(cacheDir, `callcard_${targetUID}_${Date.now()}.png`);
    await fs.writeFile(imgPath, imgBuffer);

    return message.reply(
      {
        body: `📞 𝐆𝐑𝐎𝐔𝐏 𝐂𝐀𝐋𝐋 𝐉𝐎𝐈𝐍𝐄𝐃\n━━━━━━━━━━━━━━━━━━\n👤 𝐍𝐚𝐦𝐞: ${userName}\n🎨 𝐃𝐞𝐬𝐢𝐠𝐧: #${(currentDesign % THEMES.length) + 1}/12`,
        attachment: fs.createReadStream(imgPath)
      },
      () => fs.remove(imgPath).catch(() => {})
    );
  }
};
