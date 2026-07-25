const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    uid: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["superAdmin", "customer"], default: "customer" },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    cartData: { type: Object, default: {} }
}, { timestamps: true });


const User = mongoose.models.users || mongoose.model("users", schema);


module.exports = User;