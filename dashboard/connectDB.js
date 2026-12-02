const path = require("path");
const fs = require("fs");

const isDevelopment = process.env.NODE_ENV === "development";

const configPath = path.join(
	__dirname,
	"..",
	isDevelopment ? "config.dev.json" : "config.json"
);

const configCommandsPath = path.join(
	__dirname,
	"..",
	isDevelopment ? "configCommands.dev.json" : "configCommands.json"
);

function loadConfig(filePath, name) {
	if (!fs.existsSync(filePath))
		throw new Error(`${name} file not found: ${filePath}`);

	try {
		return require(filePath);
	}
	catch (err) {
		throw new Error(`Failed to load ${name}: ${err.message}`);
	}
}

global.GoatBot = {
	config: loadConfig(configPath, "Configuration"),
	configCommands: loadConfig(configCommandsPath, "Command configuration")
};

global.utils = require("../utils.js");

global.client = {
	database: {
		creatingThreadData: [],
		creatingUserData: [],
		creatingDashBoardData: []
	}
};

global.db = {
	allThreadData: [],
	allUserData: [],
	globalData: []
};

module.exports = async function () {
	try {
		const controller = await require(
			path.join(__dirname, "..", "database/controller/index.js")
		)(null);

		if (!controller)
			throw new Error("Database controller returned empty result");

		const {
			threadModel,
			userModel,
			dashBoardModel,
			globalModel,
			threadsData,
			usersData,
			dashBoardData,
			globalData
		} = controller;

		return {
			threadModel,
			userModel,
			dashBoardModel,
			globalModel,
			threadsData,
			usersData,
			dashBoardData,
			globalData
		};
	}
	catch (err) {
		console.error("Dashboard database initialization failed:", err);
		throw err;
	}
};
