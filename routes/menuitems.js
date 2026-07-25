const express = require('express');
const multer = require('multer');
const router = express.Router();
const { getRandomID } = require('../config/global');
const { verifyToken } = require('../middlewares/auth');

const Users = require('../models/auth');
const menuitems = require('../models/menuitems');
const { cloudinary } = require('../config/cloudinary');

const storage = multer.memoryStorage();
const upload = multer({ storage });



router.post('/add-menuitem', [verifyToken, upload.fields([{ name: 'image' }])], async (req, res) => {
    try {
        const { itemName, itemCategory, itemPrice, status, isPopular } = req.body;
        const { uid } = req;

        const user = await Users.findOne({ uid });
        if (!user || user.role !== 'superAdmin') {
            return res.status(403).json({ message: 'Unauthorized', isError: true });
        }

        if (!itemName || !itemCategory || !itemPrice || !status) {
            return res.status(400).json({ message: 'Required fields are missing', isError: true });
        }

        let imageURL = "", imagePublicId = "";
        if (req.files && req.files['image'] && req.files['image'][0]) {
            await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream({
                    folder: 'menuitems',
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
            return res.status(400).json({ message: 'Image is required', isError: true });
        }

        const itemId = getRandomID();
        const newmenuitem = new menuitems({
            itemId,
            itemName,
            itemCategory,
            itemPrice: Number(itemPrice),
            status: status || 'In Stock',
            isPopular: isPopular === 'true' || isPopular === true,
            imageURL,
            imagePublicId
        });

        await newmenuitem.save();
        res.status(201).json({ success: true, message: 'Menu item added successfully', menuItem: newmenuitem, isError: false });
    } catch (err) {
        console.error("Error in add-menuitem:", err);
        res.status(500).json({ success: false, message: err.message || 'Internal Server Error', isError: true });
    }
});



router.get('/get-menuitems', async (req, res) => {
    try {
        const data = await menuitems.find();


        if (!data || data.length === 0) {
            return res.status(200).json({
                success: true,
                menuitems: [],
                menuItems: [],
                isError: false,
                message: 'No menu items found'
            });
        }

        res.status(200).json({
            success: true,
            menuitems: data,
            menuItems: data,
            isError: false
        });
    } catch (err) {
        console.error("Error in get-menuitems:", err);
        res.status(500).json({ success: false, message: err.message || 'Internal Server Error', isError: true });
    }
});



router.put('/update-menuitem/:itemId', [verifyToken, upload.fields([{ name: 'image' }])], async (req, res) => {
    try {
        const { itemId } = req.params;
        const { itemName, itemCategory, itemPrice, status, isPopular } = req.body;
        const { uid } = req;

        const user = await Users.findOne({ uid });
        if (!user || user.role !== 'superAdmin') {
            return res.status(403).json({ message: 'Unauthorized', isError: true });
        }

        const menuitem = await menuitems.findOne({ itemId });
        if (!menuitem) {
            return res.status(404).json({ message: 'Menu item not found', isError: true });
        }

        if (itemName !== undefined) menuitem.itemName = itemName;
        if (itemCategory !== undefined) menuitem.itemCategory = itemCategory;
        if (itemPrice !== undefined) menuitem.itemPrice = Number(itemPrice);
        if (status !== undefined) menuitem.status = status;
        if (isPopular !== undefined) menuitem.isPopular = isPopular === 'true' || isPopular === true;

        if (req.files && req.files['image'] && req.files['image'][0]) {
            if (menuitem.imagePublicId) {
                try {
                    await cloudinary.uploader.destroy(menuitem.imagePublicId);
                } catch (cloudinaryErr) {
                    console.error("Failed to delete old image from Cloudinary:", cloudinaryErr);
                }
            }

            await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream({
                    folder: 'menuitems',
                }, (err, result) => {
                    if (err) { reject(err); return; }
                    menuitem.imageURL = result.secure_url;
                    menuitem.imagePublicId = result.public_id;
                    resolve();
                });
                uploadStream.end(req.files['image'][0].buffer);
            });
        }

        await menuitem.save();
        res.status(200).json({ success: true, message: 'Menu item updated successfully', menuitem, isError: false });
    } catch (err) {
        console.error("Error in update-menuitem:", err);
        res.status(500).json({ success: false, message: err.message || 'Internal Server Error', isError: true });
    }
});




router.delete('/delete-menuitem/:itemId', verifyToken, async (req, res) => {
    try {
        const { itemId } = req.params;
        const { uid } = req;

        const user = await Users.findOne({ uid });
        if (!user || user.role !== 'superAdmin') {
            return res.status(403).json({ message: 'Unauthorized', isError: true });
        }

        const menuItem = await menuitems.findOne({ itemId });
        if (!menuItem) {
            return res.status(404).json({ message: 'Menu item not found', isError: true });
        }

        if (menuItem.imagePublicId) {
            try {
                await cloudinary.uploader.destroy(menuItem.imagePublicId);
            } catch (cloudinaryErr) {
                console.error("Failed to delete image from Cloudinary on item deletion:", cloudinaryErr);
            }
        }

        await menuItem.deleteOne();
        res.status(200).json({ success: true, message: 'Menu item deleted successfully', isError: false });
    } catch (err) {
        console.error("Error in delete-menuitem:", err);
        res.status(500).json({ success: false, message: 'Internal Server Error', isError: true });
    }
});

module.exports = router;