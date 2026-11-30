
const { graphQlQueryToJson } = require("graphql-query-to-json");
const ora = require("ora");
const { log, getText } = global.utils;
const { config } = global.GoatBot;
const databaseType = config.database.type;

function fakeGraphql(query, data, obj = {}) {
	if (typeof query !== "string" && typeof query !== "object")
		throw new Error(`Invalid query type: ${typeof query}`);
	if (query == "{}" || !data)
		return data;
	if (typeof query === "string")
		query = graphQlQueryToJson(query).query;

	for (const key of Object.keys(query || {})) {
		if (typeof query[key] === "object") {
			if (!Array.isArray(data[key]))
				obj[key] = Object.prototype.hasOwnProperty.call(data, key)
					? fakeGraphql(query[key], data[key] || {}, obj[key])
					: null;
			else
				obj[key] = Object.prototype.hasOwnProperty.call(data, key)
					? data[key].map(item => fakeGraphql(query[key], item, {}))
					: null;
		}
		else
			obj[key] = Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
	}
	return obj;
}

module.exports = async function (api) {
	let threadModel, userModel, dashBoardModel, globalModel, sequelize = null;

	switch (databaseType) {
		case "mongodb": {
			const spin = ora(getText("indexController", "connectingMongoDB"));
			spin.start();
			try {
				({ threadModel, userModel, dashBoardModel, globalModel } =
					await require("../connectDB/connectMongoDB.js")(config.database.uriMongodb));
				spin.succeed();
				log.info("MONGODB", getText("indexController", "connectMongoDBSuccess"));
			}
			catch (err) {
				spin.fail();
				log.error("MONGODB", getText("indexController", "connectMongoDBError"), err);
				throw err;
			}
			break;
		}

		case "sqlite": {
			const spin = ora(getText("indexController", "connectingMySQL"));
			spin.start();
			try {
				({ threadModel, userModel, dashBoardModel, globalModel, sequelize } =
					await require("../connectDB/connectSqlite.js")());
				spin.succeed();
				log.info("SQLITE", getText("indexController", "connectMySQLSuccess"));
			}
			catch (err) {
				spin.fail();
				log.error("SQLITE", getText("indexController", "connectMySQLError"), err);
				throw err;
			}
			break;
		}

		default:
			throw new Error(`Unsupported database type: ${databaseType}`);
	}

	const threadsData = await require("./threadsData.js")(databaseType, threadModel, api, fakeGraphql);
	const usersData = await require("./usersData.js")(databaseType, userModel, api, fakeGraphql);
	const dashBoardData = await require("./dashBoardData.js")(databaseType, dashBoardModel, fakeGraphql);
	const globalData = await require("./globalData.js")(databaseType, globalModel, fakeGraphql);

	global.db = {
		...global.db,
		threadModel,
		userModel,
		dashBoardModel,
		globalModel,
		threadsData,
		usersData,
		dashBoardData,
		globalData,
		sequelize
	};

	return {
		threadModel,
		userModel,
		dashBoardModel,
		globalModel,
		threadsData,
		usersData,
		dashBoardData,
		globalData,
		sequelize,
		databaseType
	};
};
