const express = require("express");
const router = express.Router();
const User = require("../models/auth");
const { verifyToken } = require("../middlewares/auth");


router.post("/add", verifyToken, async (req, res) => {
    try {
        const { itemId } = req.body;
        const { uid } = req;

        let userData = await User.findOne({ uid });
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        let cartData = userData.cartData || {};
        if (!cartData[itemId]) {
            cartData[itemId] = 1;
        } else {
            cartData[itemId] += 1;
        }

        await User.findOneAndUpdate({ uid }, { cartData });
        res.json({ success: true, message: "Added To Cart", cartData });
    } catch (error) {
        console.error("Error adding to cart:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});


router.post("/remove", verifyToken, async (req, res) => {
    try {
        const { itemId } = req.body;
        const { uid } = req;

        let userData = await User.findOne({ uid });
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        let cartData = userData.cartData || {};
        if (cartData[itemId] && cartData[itemId] > 0) {
            cartData[itemId] -= 1;
            if (cartData[itemId] === 0) {
                delete cartData[itemId];
            }
        }

        await User.findOneAndUpdate({ uid }, { cartData });
        res.json({ success: true, message: "Removed From Cart", cartData });
    } catch (error) {
        console.error("Error removing from cart:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});


router.post("/get", verifyToken, async (req, res) => {
    try {
        const { uid } = req;
        let userData = await User.findOne({ uid });
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        let cartData = userData.cartData || {};
        res.json({ success: true, cartData });
    } catch (error) {
        console.error("Error fetching cart data:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;