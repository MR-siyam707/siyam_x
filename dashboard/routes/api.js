const stream = require("stream");
const express = require("express");
const path = require("path");
const mimeDB = require("mime-db");
const router = express.Router();

module.exports = function ({
	isAuthenticated,
	isVeryfiUserIDFacebook,
	checkHasAndInThread,
	threadsData,
	drive,
	checkAuthConfigDashboardOfThread,
	usersData,
	createLimiter,
	middlewareCheckAuthConfigDashboardOfThread,
	isVideoFile
}) {
	const apiLimiter = createLimiter(1000 * 60 * 5, 10);

	const sendError = (res, status, error, message) => {
		return res.status(status).json({
			status: "error",
			error,
			message
		});
	};

	const validAttachmentLocations = [
		"data.welcomeAttachment",
		"data.leaveAttachment"
	];

	const validAttachmentTypes = [
		"welcomeAttachment",
		"leaveAttachment"
	];

	const safeArray = value => Array.isArray(value) ? value : [];

	router
		.post(
			"/delete/:slug",
			[
				isAuthenticated,
				isVeryfiUserIDFacebook,
				checkHasAndInThread,
				middlewareCheckAuthConfigDashboardOfThread,
				apiLimiter
			],
			async function (req, res) {
				try {
					const { fileIDs, threadID, location } = req.body;

					if (!Array.isArray(fileIDs) || !fileIDs.length)
						return sendError(res, 400, "FILE_ID_NOT_FOUND", "Please provide file IDs");

					if (fileIDs.length > 20)
						return sendError(res, 400, "TOO_MANY_FILES", "Maximum 20 files per request");

					if (!threadID)
						return sendError(res, 400, "THREAD_ID_NOT_FOUND", "Please provide thread ID");

					if (!validAttachmentLocations.includes(location))
						return sendError(res, 400, "LOCATION_NOT_FOUND", "Invalid location");

					if (fileIDs.some(id => typeof id !== "string" || !id.trim()))
						return sendError(res, 400, "INVALID_FILE_ID", "Invalid file ID");

					const uniqueIDs = [...new Set(fileIDs)];

					const threadData = await threadsData.get(threadID);

					if (!threadData)
						return sendError(res, 404, "COULD_NOT_FOUND_THREAD", "Thread data not found");

					const currentIDs = safeArray(
						await threadsData.get(threadID, location, [])
					);

					const IDsToDelete = uniqueIDs.filter(id => currentIDs.includes(id));
					const notFound = uniqueIDs.filter(id => !currentIDs.includes(id));

					const success = [];
					const failed = [];

					for (const fileID of notFound) {
						failed.push({
							id: fileID,
							error: "FILE_ID_NOT_FOUND",
							message: "File ID not found in location"
						});
					}

					for (const fileID of IDsToDelete) {
						try {
							await drive.deleteFile(fileID);
							success.push(fileID);
						}
						catch (err) {
							failed.push({
								id: fileID,
								error: err.error || "DELETE_FAILED",
								message: err.message || "Unable to delete file"
							});
						}
					}

					const updatedIDs = currentIDs.filter(id => !success.includes(id));

					await threadsData.set(threadID, updatedIDs, location);

					return res.json({
						status: "success",
						success,
						failed
					});
				}
				catch (err) {
					console.error("Dashboard file delete error:", err);
					return sendError(res, 500, "SERVER_ERROR", "Unable to delete files");
				}
			}
		)

		.post(
			"/upload/:type",
			[
				isAuthenticated,
				isVeryfiUserIDFacebook,
				checkHasAndInThread,
				middlewareCheckAuthConfigDashboardOfThread,
				apiLimiter
			],
			async function (req, res) {
				try {
					const { threadID, commandName } = req.body;
					const { type } = req.params;
					const userID = req.user.facebookUserID;

					if (!threadID)
						return sendError(res, 400, "THREAD_ID_NOT_FOUND", "Thread ID not found");

					if (typeof commandName !== "string" || !commandName.trim())
						return sendError(res, 400, "COMMAND_NAME_NOT_FOUND", "Command name not found");

					if (!validAttachmentTypes.includes(type))
						return sendError(res, 400, "TYPE_ERROR", "Invalid upload type");

					if (!checkAuthConfigDashboardOfThread(req.threadData, userID))
						return sendError(res, 403, "PERMISSION_DENIED", "You are not authorized to upload files");

					if (!req.files)
						return sendError(res, 400, "FILE_NOT_FOUND", "No files were uploaded");

					let files = Object.values(req.files);

					if (!files.length)
						return sendError(res, 400, "FILE_NOT_FOUND", "No files were uploaded");

					if (files.length > 20)
						return sendError(res, 400, "TOO_MANY_FILES", "Maximum 20 files per request");

					const currentIDs = safeArray(
						await threadsData.get(threadID, `data.${type}`, [])
					);

					if (currentIDs.length + files.length > 20)
						return sendError(
							res,
							400,
							"TOO_MANY_FILES",
							`Maximum 20 files. Current files: ${currentIDs.length}`
						);

					const pendingUpload = [];

					for (let i = 0; i < files.length; i++) {
						const file = files[i];

						if (!file || !Buffer.isBuffer(file.data))
							continue;

						const isVideo = Boolean(isVideoFile(file.mimetype));
						const maxSize = isVideo
							? 83 * 1024 * 1024
							: 25 * 1024 * 1024;

						if (file.size > maxSize) {
							pendingUpload.push({
								count: i,
								rootName: file.name,
								error: "FILE_TOO_LARGE",
								message: `Maximum file size is ${isVideo ? 83 : 25}MB`
							});
							continue;
						}

						const extensionFromName = path.extname(file.name || "")
							.replace(".", "")
							.toLowerCase();

						const extensionFromMime = mimeDB[file.mimetype]?.extensions?.[0];

						const extension = (extensionFromName || extensionFromMime || "unknown")
							.replace(/[^a-z0-9]/g, "")
							.slice(0, 15) || "unknown";

						const safeCommandName = commandName
							.replace(/[^a-zA-Z0-9_-]/g, "")
							.slice(0, 50) || "upload";

						const newFileName = `${safeCommandName}_${threadID}_${userID}_${global.utils.getTime()}_${i}.${extension}`;

						pendingUpload.push({
							count: i,
							rootName: file.name,
							newFileName,
							file: file.data
						});
					}

					const success = [];
					const failed = [];

					for (const item of pendingUpload) {
						if (item.error) {
							failed.push({
								error: item.error,
								message: item.message,
								rootName: item.rootName,
								count: item.count
							});
							continue;
						}

						try {
							const bufferStream = new stream.PassThrough();
							bufferStream.end(item.file);

							const uploaded = await drive.uploadFile(
								item.newFileName,
								bufferStream
							);

							success.push({
								id: uploaded.id,
								mimeType: uploaded.mimeType,
								webContentLink: uploaded.webContentLink,
								webViewLink: uploaded.webViewLink,
								iconLink: uploaded.iconLink,
								thumbnailLink: uploaded.thumbnailLink,
								createdTime: uploaded.createdTime,
								fileExtension: uploaded.fileExtension,
								size: uploaded.size,
								imageMediaMetadata: uploaded.imageMediaMetadata || null,
								fullFileExtension: uploaded.fullFileExtension,
								urlDownload: drive.getUrlDownload(uploaded.id),
								rootName: item.rootName,
								count: item.count,
								newFileName: item.newFileName
							});
						}
						catch (err) {
							failed.push({
								error: err.error || "UPLOAD_FAILED",
								message: err.message || "Upload failed",
								rootName: item.rootName,
								count: item.count
							});
						}
					}

					const uploadedIDs = success.map(file => file.id);

					if (uploadedIDs.length) {
						try {
							await threadsData.set(
								threadID,
								[...currentIDs, ...uploadedIDs],
								`data.${type}`
							);
						}
						catch (err) {
							console.error("Upload database save error:", err);

							for (const file of success) {
								try {
									await drive.deleteFile(file.id);
								}
								catch (deleteErr) {
									console.error("Upload rollback error:", deleteErr);
								}
							}

							return sendError(
								res,
								500,
								"FAILED_TO_SAVE_DATA",
								"Unable to save uploaded files"
							);
						}
					}

					return res.json({
						status: "success",
						success,
						failed
					});
				}
				catch (err) {
					console.error("Dashboard file upload error:", err);
					return sendError(res, 500, "SERVER_ERROR", "Unable to upload files");
				}
			}
		)

		.post(
			"/thread/setData/:slug",
			[
				isAuthenticated,
				isVeryfiUserIDFacebook,
				checkHasAndInThread,
				middlewareCheckAuthConfigDashboardOfThread,
				apiLimiter
			],
			async function (req, res) {
				try {
					const { slug } = req.params;
					const { threadID, type } = req.body;

					if (!threadID)
						return sendError(res, 400, "THREAD_ID_NOT_FOUND", "Thread ID not found");

					if (!checkAuthConfigDashboardOfThread(req.threadData, req.user.facebookUserID))
						return sendError(res, 403, "PERMISSION_DENIED", "Permission denied");

					const threadData = await threadsData.get(threadID);

					if (!threadData || !threadData.data)
						return sendError(res, 404, "THREAD_NOT_FOUND", "Thread data not found");

					switch (slug) {
						case "welcomeAttachment":
						case "leaveAttachment": {
							const { attachmentIDs } = req.body;

							if (!Array.isArray(attachmentIDs))
								return sendError(res, 400, "INVALID_ATTACHMENT_IDS", "Attachment IDs must be an array");

							if (attachmentIDs.some(id => typeof id !== "string"))
								return sendError(res, 400, "INVALID_ATTACHMENT_IDS", "Invalid attachment IDs");

							if (!threadData.data[slug])
								threadData.data[slug] = [];

							if (type === "add") {
								threadData.data[slug] = [
									...new Set([
										...threadData.data[slug],
										...attachmentIDs
									])
								];
							}
							else if (type === "delete") {
								threadData.data[slug] = threadData.data[slug]
									.filter(item => !attachmentIDs.includes(item));
							}
							else {
								return sendError(res, 400, "INVALID_TYPE", "Invalid attachment operation");
							}

							if (threadData.data[slug].length > 20)
								return sendError(res, 400, "TOO_MANY_FILES", "Maximum 20 attachments allowed");

							break;
						}

						case "welcomeMessage":
						case "leaveMessage": {
							const { message } = req.body;

							if (type === "update") {
								if (typeof message !== "string")
									return sendError(res, 400, "INVALID_MESSAGE", "Message must be a string");

								threadData.data[slug] = message;
							}
							else if (type === "delete") {
								delete threadData.data[slug];
							}
							else {
								return sendError(res, 400, "INVALID_TYPE", "Invalid message operation");
							}

							break;
						}

						case "settings": {
							const { updateData } = req.body;

							if (!updateData || typeof updateData !== "object" || Array.isArray(updateData))
								return sendError(res, 400, "INVALID_SETTINGS", "Invalid settings data");

							if (!threadData.settings)
								threadData.settings = {};

							for (const key of Object.keys(updateData)) {
								if (typeof updateData[key] !== "boolean" &&
									updateData[key] !== "true" &&
									updateData[key] !== "false")
									return sendError(res, 400, "INVALID_SETTINGS_VALUE", "Settings values must be boolean");

								threadData.settings[key] = updateData[key] === true || updateData[key] === "true";
							}

							break;
						}

						default:
							return sendError(res, 400, "INVALID_SLUG", "Invalid data field");
					}

					await threadsData.set(threadID, threadData);

					return res.json({
						status: "success"
					});
				}
				catch (err) {
					console.error("Dashboard setData error:", err);
					return sendError(res, 500, "FAILED_TO_SAVE_DATA", "Unable to save data");
				}
			}
		)

		.get(
			"/getUserData",
			[isAuthenticated, isVeryfiUserIDFacebook],
			async (req, res) => {
				try {
					const uid = req.user.facebookUserID;
					const userData = await usersData.get(uid);

					return res.status(200).json({
						status: "success",
						data: userData
					});
				}
				catch (err) {
					console.error("Dashboard getUserData error:", err);

					return res.status(500).json({
						status: "error",
						message: "Unable to retrieve user data"
					});
				}
			}
		);

	return router;
};
