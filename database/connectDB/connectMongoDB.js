module.exports = async function (uriConnect) {
	const mongoose = require("mongoose");

	const threadModel = require("../models/mongodb/thread.js");
	const userModel = require("../models/mongodb/user.js");
	const dashBoardModel = require("../models/mongodb/userDashBoard.js");
	const globalModel = require("../models/mongodb/global.js");

	if (!uriConnect || typeof uriConnect !== "string")
		throw new Error("MongoDB connection URI is missing or invalid.");

	mongoose.set("strictQuery", true);

	try {
		if (mongoose.connection.readyState !== 1) {
			await mongoose.connect(uriConnect, {
				serverSelectionTimeoutMS: 15000,
				connectTimeoutMS: 15000,
				socketTimeoutMS: 45000,
				maxPoolSize: 10,
				minPoolSize: 1,
				retryWrites: true
			});
		}

		return {
			threadModel,
			userModel,
			dashBoardModel,
			globalModel
		};
	}
	catch (error) {
		try {
			await mongoose.disconnect();
		}
		catch (_) {}

		throw new Error(`MongoDB connection failed: ${error.message}`);
	}
};
