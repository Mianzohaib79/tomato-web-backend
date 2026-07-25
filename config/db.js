const mongoose = require("mongoose");

const { MONGODB_PASSWORD, MONGODB_USERNAME, MONGODB_URI } = process.env;

const connectDB = async () => {
    try {
        const uri = MONGODB_URI || `mongodb+srv://${MONGODB_USERNAME}:${MONGODB_PASSWORD}@cluster0.yigu31m.mongodb.net/?appName=Cluster0`;
        await mongoose.connect(uri);
        console.log("Connected to MongoDB Successfully! 🚀");
    } catch (error) {
        console.log("MongoDB Connection Error: ", error);
        process.exit(1);
    }
};

module.exports = connectDB;