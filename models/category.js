const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
    categoryId: { type: String, required: true, unique: true },
    categoryName: { type: String, required: true, unique: true, trim: true },
    imageURL: { type: String, required: true },
    imagePublicId: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.models.categories || mongoose.model('categories', categorySchema);
