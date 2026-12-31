const mongoose = require("mongoose");
const { ATLAS_URI } = require("../configs");

// Lets the error through: the server must not start without a database.
const connect = async () => {
    await mongoose.connect(ATLAS_URI);
    console.log("Connected to the database");
};

const disconnect = () => mongoose.disconnect();

const isConnected = () => mongoose.connection.readyState === mongoose.ConnectionStates.connected;

// Mongoose creates missing indexes in the background. Without this, a failed build is silent.
const reportIndexErrors = () => {
    for (const model of Object.values(mongoose.models)) {
        model.init().catch((error) => {
            console.error(`Could not create the indexes of ${model.modelName}: ${error.message}`);
        });
    }
};

module.exports = {
    connect,
    disconnect,
    isConnected,
    reportIndexErrors,
};
