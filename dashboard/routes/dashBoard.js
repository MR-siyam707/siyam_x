const express = require("express");
const router = express.Router();

module.exports = function ({
	isAuthenticated,
	isVeryfiUserIDFacebook,
	checkHasAndInThread,
	threadsData,
	checkAuthConfigDashboardOfThread,
	imageExt,
	videoExt,
	audioExt,
	convertSize,
	drive,
	isVideoFile
}) {
	async function getAttachments(fileIDs = []) {
		if (!Array.isArray(fileIDs) || !drive?.default?.files?.get)
			return [];

		const results = await Promise.allSettled(
			fileIDs.map(fileId =>
				drive.default.files.get({
					fileId,
					fields: "name,mimeType,size,id,createdTime,webContentLink,fileExtension"
				})
			)
		);

		return results
			.filter(result => result.status === "fulfilled")
			.map(({ value }) => ({
				...value.data,
				urlDownload: value.data.webContentLink
			}));
	}

	router
		.get("/", [isAuthenticated, isVeryfiUserIDFacebook], async (req, res) => {
			try {
				const allThread = await threadsData.getAll();

				const threads = (Array.isArray(allThread) ? allThread : [])
					.filter(thread =>
						Array.isArray(thread.members) &&
						thread.members.some(member =>
							String(member.userID) === String(req.user.facebookUserID) &&
							member.inGroup
						)
					);

				return res.render("dashboard", { threads });
			}
			catch (err) {
				console.error("Dashboard thread list error:", err);
				req.flash("errors", { msg: "Unable to load dashboard." });
				return res.redirect("/");
			}
		})

		.get("/:threadID", [isAuthenticated, isVeryfiUserIDFacebook, checkHasAndInThread], async (req, res) => {
			try {
				const threadData = req.threadData;

				if (!threadData)
					return res.redirect("/dashboard");

				let authConfigDashboard = true;
				const warnings = [];

				if (!checkAuthConfigDashboardOfThread(threadData, req.user.facebookUserID)) {
					warnings.push({
						msg: "[!] Chỉ quản trị viên của nhóm chat hoặc những thành viên được cho phép mới có thể chỉnh sửa dashboard"
					});
					authConfigDashboard = false;
				}

				delete req.threadData;

				return res.render("dashboard-thread", {
					threadData,
					threadDataJSON: encodeURIComponent(JSON.stringify(threadData)),
					authConfigDashboard,
					warnings
				});
			}
			catch (err) {
				console.error("Dashboard thread error:", err);
				return res.status(500).send("Unable to load thread dashboard.");
			}
		})

		.get("/:threadID/:command", [isAuthenticated, isVeryfiUserIDFacebook, checkHasAndInThread], async (req, res) => {
			try {
				const command = req.params.command;
				const threadData = req.threadData;

				if (!threadData)
					return res.redirect("/dashboard");

				const threadDataJSON = encodeURIComponent(JSON.stringify(threadData));

				const variables = {
					threadID: req.params.threadID,
					threadData,
					threadDataJSON,
					command,
					imageExt,
					videoExt,
					audioExt,
					convertSize,
					isVideoFile
				};

				let renderFile;

				switch (command) {
					case "welcome": {
						renderFile = "dashboard-welcome";

						variables.welcomeAttachments = await getAttachments(
							threadData.data?.welcomeAttachment
						);

						variables.defaultWelcomeMessage =
							global.GoatBot?.configCommands?.envEvents?.welcome?.defaultWelcomeMessage || "";

						break;
					}

					case "leave": {
						renderFile = "dashboard-leave";

						variables.leaveAttachments = await getAttachments(
							threadData.data?.leaveAttachment
						);

						variables.defaultLeaveMessage =
							global.GoatBot?.configCommands?.envEvents?.leave?.defaultLeaveMessage || "";

						break;
					}

					case "rankup": {
						renderFile = "dashboard-rankup";
						break;
					}

					case "custom-cmd": {
						renderFile = "dashboard-custom-cmd";
						break;
					}

					default: {
						req.flash("errors", { msg: "Command not found" });
						return res.redirect("/dashboard");
					}
				}

				return res.render(renderFile, variables);
			}
			catch (err) {
				console.error("Dashboard command page error:", err);
				return res.status(500).send("Unable to load dashboard page.");
			}
		});

	return router;
};
