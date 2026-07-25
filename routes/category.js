const express = require('express');
const multer = require('multer');
const router = express.Router();
const { getRandomID } = require('../config/global');
const { verifyToken } = require('../middlewares/auth');

const Users = require('../models/auth');
const Categories = require('../models/category');
const { cloudinary } = require('../config/cloudinary');

const storage = multer.memoryStorage();
const upload = multer({ storage });

// Default initial categories data to seed if DB is empty
const defaultCategories = [
    { categoryName: "Salad", imageURL: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=300&auto=format&fit=crop&q=80" },
    { categoryName: "Rolls", imageURL: "https://images.unsplash.com/photo-1544025162-d76694265947?w=300&auto=format&fit=crop&q=80" },
    { categoryName: "Deserts", imageURL: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=300&auto=format&fit=crop&q=80" },
    { categoryName: "Sandwich", imageURL: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=300&auto=format&fit=crop&q=80" },
    { categoryName: "Cake", imageURL: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=300&auto=format&fit=crop&q=80" },
    { categoryName: "Pure Veg", imageURL: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&auto=format&fit=crop&q=80" },
    { categoryName: "Pasta", imageURL: "https://images.unsplash.com/photo-1621996346565-e3d5d6281270?w=300&auto=format&fit=crop&q=80" },
    { categoryName: "Noodles", imageURL: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=300&auto=format&fit=crop&q=80" }
];

// 1. POST: Add a new Category
router.post('/add-category', [verifyToken, upload.fields([{ name: 'image' }])], async (req, res) => {
    try {
        const { categoryName } = req.body;
        const { uid } = req;

        const user = await Users.findOne({ uid });
        if (!user || user.role !== 'superAdmin') {
            return res.status(403).json({ message: 'Unauthorized: Only SuperAdmin can add categories', isError: true });
        }

        if (!categoryName) {
            return res.status(400).json({ message: 'Category name is required', isError: true });
        }

        const existingCategory = await Categories.findOne({ 
            categoryName: { $regex: new RegExp(`^${categoryName.trim()}$`, "i") } 
        });
        if (existingCategory) {
            return res.status(400).json({ message: 'Category with this name already exists', isError: true });
        }

        let imageURL = "", imagePublicId = "";
        if (req.files && req.files['image'] && req.files['image'][0]) {
            await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream({
                    folder: 'categories',
                }, (err, result) => {
                    if (err) { reject(err); return; }
                    imageURL = result.secure_url;
                    imagePublicId = result.public_id;
                    resolve();
                });
                uploadStream.end(req.files['image'][0].buffer);
            });
        }

        if (!imageURL) {
            return res.status(400).json({ message: 'Category image is required', isError: true });
        }

        const categoryId = getRandomID();
        const newCategory = new Categories({
            categoryId,
            categoryName: categoryName.trim(),
            imageURL,
            imagePublicId
        });

        await newCategory.save();
        res.status(201).json({ success: true, message: 'Category added successfully', category: newCategory, isError: false });
    } catch (err) {
        console.error("Error in add-category:", err);
        res.status(500).json({ success: false, message: err.message || 'Internal Server Error', isError: true });
    }
});

// 2. GET: Get all Categories (Seeds default categories if collection is empty)
router.get('/get-categories', async (req, res) => {
    try {
        let data = await Categories.find().sort({ createdAt: 1 });

        // If database has no categories yet, seed initial default categories
        if (!data || data.length === 0) {
            const seedPromises = defaultCategories.map(cat => {
                return new Categories({
                    categoryId: getRandomID(),
                    categoryName: cat.categoryName,
                    imageURL: cat.imageURL,
                    imagePublicId: ""
                }).save();
            });
            await Promise.all(seedPromises);
            data = await Categories.find().sort({ createdAt: 1 });
        }

        res.status(200).json({
            success: true,
            categories: data,
            isError: false
        });
    } catch (err) {
        console.error("Error in get-categories:", err);
        res.status(500).json({ success: false, message: err.message || 'Internal Server Error', isError: true });
    }
});

// 3. PUT: Update an existing Category
router.put('/update-category/:categoryId', [verifyToken, upload.fields([{ name: 'image' }])], async (req, res) => {
    try {
        const { categoryId } = req.params;
        const { categoryName } = req.body;
        const { uid } = req;

        const user = await Users.findOne({ uid });
        if (!user || user.role !== 'superAdmin') {
            return res.status(403).json({ message: 'Unauthorized: Only SuperAdmin can edit categories', isError: true });
        }

        const category = await Categories.findOne({ categoryId });
        if (!category) {
            return res.status(404).json({ message: 'Category not found', isError: true });
        }

        if (categoryName !== undefined && categoryName.trim() !== "") {
            category.categoryName = categoryName.trim();
        }

        if (req.files && req.files['image'] && req.files['image'][0]) {
            if (category.imagePublicId) {
                try {
                    await cloudinary.uploader.destroy(category.imagePublicId);
                } catch (cloudinaryErr) {
                    console.error("Failed to delete old category image from Cloudinary:", cloudinaryErr);
                }
            }

            await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream({
                    folder: 'categories',
                }, (err, result) => {
                    if (err) { reject(err); return; }
                    category.imageURL = result.secure_url;
                    category.imagePublicId = result.public_id;
                    resolve();
                });
                uploadStream.end(req.files['image'][0].buffer);
            });
        }

        await category.save();
        res.status(200).json({ success: true, message: 'Category updated successfully', category, isError: false });
    } catch (err) {
        console.error("Error in update-category:", err);
        res.status(500).json({ success: false, message: err.message || 'Internal Server Error', isError: true });
    }
});

// 4. DELETE: Delete a Category
router.delete('/delete-category/:categoryId', verifyToken, async (req, res) => {
    try {
        const { categoryId } = req.params;
        const { uid } = req;

        const user = await Users.findOne({ uid });
        if (!user || user.role !== 'superAdmin') {
            return res.status(403).json({ message: 'Unauthorized: Only SuperAdmin can delete categories', isError: true });
        }

        const category = await Categories.findOne({ categoryId });
        if (!category) {
            return res.status(404).json({ message: 'Category not found', isError: true });
        }

        if (category.imagePublicId) {
            try {
                await cloudinary.uploader.destroy(category.imagePublicId);
            } catch (cloudinaryErr) {
                console.error("Failed to delete category image from Cloudinary on deletion:", cloudinaryErr);
            }
        }

        await category.deleteOne();
        res.status(200).json({ success: true, message: 'Category deleted successfully', isError: false });
    } catch (err) {
        console.error("Error in delete-category:", err);
        res.status(500).json({ success: false, message: 'Internal Server Error', isError: true });
    }
});

module.exports = router;
