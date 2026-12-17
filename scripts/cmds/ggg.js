const axios = require("axios");

const AUDIO_URL = "https://files.catbox.moe/n7llk8.mp3";

module.exports = {
	config: {
		name: "ggg",
		version: "1.0.0",
		author: "SIYAM",
		countDown: 5,
		role: 0,
		shortDescription: {
			en: "Play the ghazal audio"
		},
		description: {
			en: "Sends the ghazal MP3 as an audio attachment."
		},
		category: "media",
		guide: {
			en: "{pn} — play the ghazal audio"
		},
		aliases: ["ghazal", "গজল"]
	},

	onStart: async function ({ message }) {
		try {
			const response = await axios.get(AUDIO_URL, {
				responseType: "stream",
				timeout: 30000,
				maxRedirects: 5,
				validateStatus: status => status >= 200 && status < 300
			});

			const contentType = String(response.headers["content-type"] || "").toLowerCase();
			if (contentType && !contentType.includes("audio") && !contentType.includes("octet-stream")) {
				response.data.destroy();
				throw new Error("The link did not return an audio file.");
			}

			return message.reply({
				body: "🎧 গজল",
				attachment: response.data
			});
		}
		catch (error) {
			console.error("[ggg command]", error.message);
			return message.reply("দুঃখিত, অডিওটি এখন পাঠানো যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করো।");
		}
	}
};
