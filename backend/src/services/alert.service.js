const Alert = require("../models/Alert");

async function createAlert(payload) {
  return Alert.create(payload);
}

module.exports = { createAlert };
