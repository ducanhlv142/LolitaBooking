'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const allConfig = require(__dirname + '/../config/config.json');
// Không có cấu hình cho NODE_ENV hiện tại (vd. production) thì dùng development làm gốc
const config = { ...(allConfig[env] || allConfig.development) };
// Biến môi trường ghi đè config.json (dùng khi deploy / Docker)
if (process.env.DB_HOST) config.host = process.env.DB_HOST;
if (process.env.DB_PORT) config.port = Number(process.env.DB_PORT);
if (process.env.DB_USER) config.username = process.env.DB_USER;
if (process.env.DB_PASSWORD !== undefined) config.password = process.env.DB_PASSWORD || null;
if (process.env.DB_NAME) config.database = process.env.DB_NAME;
const db = {};

let sequelize;
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], config);
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, config);
}

fs
  .readdirSync(__dirname)
  .filter(file => {
    return (file.indexOf('.') !== 0) && (file !== basename) && (file.slice(-3) === '.js');
  })
  .forEach(file => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
