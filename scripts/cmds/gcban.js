const { getTime } = global.utils;

const LIST_LIMIT = 3;
const BAN_REASON = "Banned by bot owner";

function getGroupName(group) {
  return group.threadName || "Unnamed Group";
}

function makeGroupList(groups, title, instruction) {
  const lines = [
    "╔════════════════════════════╗",
    `║       ${title}`,
    "╠════════════════════════════╣"
  ];

  groups.forEach((group, index) => {
    lines.push(`${index + 1}. ${getGroupName(group)}`);
    lines.push(`   ID: ${group.threadID}`);
  });

  lines.push("╠════════════════════════════╣");
  lines.push(instruction);
  lines.push(`একটি লিস্ট থেকে সর্বোচ্চ ${LIST_LIMIT}টি আলাদা গ্রুপ নির্বাচন করা যাবে।`);
  lines.push("╚════════════════════════════╝");
  return lines.join("\n");
}

module.exports = {
  config: {
    name: "gcban",
    aliases: ["gclist", "gcbanlist"],
    version: "1.0.0",
    author: "SIYAM-HASAN",
    countDown: 5,
    role: 2,
    description: {
      bn: "সব গ্রুপের তালিকা, গ্রুপ ব্যান ও আনব্যান ম্যানেজমেন্ট"
    },
    category: "owner",
    guide: {
      bn: "gclist — সব গ্রুপের তালিকা\ngcbanlist — ব্যান করা গ্রুপের তালিকা\ngcban gclist / gcban gcbanlist"
    }
  },

  onStart: async function ({ api, event, args, message, threadsData, role, prefix, commandName }) {
    if (role < 2)
      return message.reply("❌ এই কমান্ডটি শুধু বট ওনার ব্যবহার করতে পারবেন।");

    // The aliases gclist and gcbanlist are also accepted as standalone commands.
    const firstWord = (event.body || "").trim().split(/\s+/)[0] || "";
    const invokedName = firstWord.startsWith(prefix)
      ? firstWord.slice(prefix.length).toLowerCase()
      : firstWord.toLowerCase();

    let action = args[0]?.toLowerCase();
    if (invokedName === "gclist" || invokedName === "gcbanlist")
      action = invokedName;
    if (action === "list") action = "gclist";
    if (action === "banned") action = "gcbanlist";

    if (!["gclist", "gcbanlist"].includes(action)) {
      return message.reply(
        "📌 ব্যবহার:\n" +
        "• gclist — সব গ্রুপের নাম ও নম্বর দেখাবে\n" +
        "• gcbanlist — ব্যান করা গ্রুপ দেখাবে\n" +
        "• gcban gclist / gcban gcbanlist"
      );
    }

    const allGroups = (await threadsData.getAll())
      .filter(group => group.isGroup === true)
      .sort((a, b) => getGroupName(a).localeCompare(getGroupName(b)));

    const groups = action === "gcbanlist"
      ? allGroups.filter(group => group.banned?.status === true)
      : allGroups;

    if (!groups.length) {
      return message.reply(
        action === "gcbanlist"
          ? "✅ বর্তমানে কোনো গ্রুপ ব্যান করা নেই।"
          : "❌ ডেটাবেজে কোনো গ্রুপ পাওয়া যায়নি।"
      );
    }

    const listText = action === "gcbanlist"
      ? makeGroupList(groups, "BANNED GROUP LIST", "↩️ আনব্যান করতে শুধু নম্বর লিখে এই মেসেজে রিপ্লাই দিন।")
      : makeGroupList(groups, "ALL GROUP LIST", "↩️ ব্যান করতে: ban 3 লিখে এই মেসেজে রিপ্লাই দিন।");

    const sent = await message.reply(listText);
    if (!sent?.messageID)
      return;

    global.GoatBot.onReply.set(sent.messageID, {
      commandName,
      author: String(event.senderID),
      threadID: String(event.threadID),
      listMessageID: sent.messageID,
      action: action === "gcbanlist" ? "unban" : "ban",
      groups: groups.map(group => ({
        threadID: String(group.threadID),
        threadName: getGroupName(group)
      })),
      used: []
    });
  },

  onReply: async function ({ api, event, Reply, message, threadsData }) {
    if (String(event.senderID) !== String(Reply.author))
      return message.reply("❌ এই লিস্টটি যিনি তৈরি করেছেন, শুধু তিনিই ব্যবহার করতে পারবেন।");

    if (String(event.threadID) !== String(Reply.threadID))
      return;

    const input = (event.body || "").trim();
    let selectedNumber;

    if (Reply.action === "ban") {
      const match = input.match(/^ban\s+(\d+)$/i);
      if (!match)
        return message.reply("⚠️ ব্যান করতে লিস্টে রিপ্লাই দিয়ে এভাবে লিখুন: ban 3");
      selectedNumber = Number(match[1]);
    }
    else {
      if (!/^\d+$/.test(input))
        return message.reply("⚠️ আনব্যান করতে শুধু সিরিয়াল নম্বর লিখে রিপ্লাই দিন।");
      selectedNumber = Number(input);
    }

    if (!Number.isInteger(selectedNumber) || selectedNumber < 1 || selectedNumber > Reply.groups.length)
      return message.reply("❌ এই নম্বরের কোনো গ্রুপ লিস্টে নেই।");

    const selected = Reply.groups[selectedNumber - 1];
    if (Reply.used.includes(selectedNumber))
      return message.reply("⚠️ এই নম্বরটি আগে ব্যবহার করা হয়েছে। অন্য একটি নম্বর দিন।");

    const threadData = await threadsData.get(selected.threadID);
    if (!threadData)
      return message.reply("❌ গ্রুপের ডেটা পাওয়া যায়নি।");

    let statusText;
    let noticeText;

    if (Reply.action === "ban") {
      if (threadData.banned?.status === true)
        return message.reply(`⚠️ ${selected.threadName} গ্রুপটি আগেই ব্যান করা আছে।`);

      const time = getTime("DD/MM/YYYY HH:mm:ss");
      await threadsData.set(selected.threadID, {
        banned: {
          status: true,
          reason: BAN_REASON,
          date: time
        }
      });

      noticeText = "🚫 এই গ্রুপটি বট ওনারের নির্দেশে বট থেকে ব্যান করা হয়েছে।";
      statusText = `✅ ব্যান সম্পন্ন: ${selected.threadName}`;
    }
    else {
      if (threadData.banned?.status !== true)
        return message.reply(`⚠️ ${selected.threadName} গ্রুপটি ব্যান করা নেই।`);

      await threadsData.set(selected.threadID, { banned: {} });
      noticeText = "✅ এই গ্রুপের বট ব্যান তুলে নেওয়া হয়েছে।";
      statusText = `✅ আনব্যান সম্পন্ন: ${selected.threadName}`;
    }

    let noticeStatus = "";
    try {
      await api.sendMessage(noticeText, selected.threadID);
      noticeStatus = "\n📨 গ্রুপে নোটিশ পাঠানো হয়েছে।";
    }
    catch (err) {
      noticeStatus = "\n⚠️ ব্যান/আনব্যান হয়েছে, তবে গ্রুপে নোটিশ পাঠানো যায়নি: " + err.message;
    }

    Reply.used.push(selectedNumber);
    const remaining = LIST_LIMIT - Reply.used.length;

    if (Reply.used.length >= LIST_LIMIT) {
      global.GoatBot.onReply.delete(Reply.listMessageID);
      try {
        await api.unsendMessage(Reply.listMessageID);
      }
      catch (err) {
        console.error("GCban list auto-delete error:", err);
      }
      return message.reply(statusText + noticeStatus + "\n🗑️ ৩টি আলাদা নির্বাচন সম্পন্ন—লিস্ট মেসেজটি মুছে দেওয়া হয়েছে।");
    }

    return message.reply(
      statusText + noticeStatus +
      `\n🔢 এই লিস্টে আরও ${remaining}টি আলাদা নির্বাচন করা যাবে।`
    );
  }
};
