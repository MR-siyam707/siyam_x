module.exports = async function () {
	const { Sequelize } = require("sequelize");
	const fs = require("fs-extra");
	const path = require("path");

	const dbPath = path.resolve(__dirname, "../data/data.sqlite");
	await fs.ensureDir(path.dirname(dbPath));

	const sequelize = new Sequelize({
		dialect: "sqlite",
		storage: dbPath,
		logging: false,
		retry: {
			max: 3,
			backoffBase: 1000
		},
		pool: {
			max: 1,
			min: 0,
			idle: 10000,
			acquire: 30000
		}
	});

	const threadModel = require("../models/sqlite/thread.js")(sequelize);
	const userModel = require("../models/sqlite/user.js")(sequelize);
	const dashBoardModel = require("../models/sqlite/userDashBoard.js")(sequelize);
	const globalModel = require("../models/sqlite/global.js")(sequelize);

	try {
		await sequelize.authenticate();
		await sequelize.sync({ force: false });

		return {
			threadModel,
			userModel,
			dashBoardModel,
			globalModel,
			sequelize
		};
	}
	catch (error) {
		await sequelize.close().catch(() => {});
		throw new Error(`SQLite connection failed: ${error.message}`);
	}
};
