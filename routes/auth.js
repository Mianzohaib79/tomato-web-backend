const express = require("express");
const router = express.Router();
const Users = require("../models/auth");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { getRandomID } = require("../config/global");
const { verifyToken, verifyAdmin } = require("../middlewares/auth.js");

// ==========================================
// 1. REGISTER ROUTE (Jo bilkul sahi chal raha hai)
// ==========================================
router.post("/register", async (req, res) => {
    try {
        const { fullName, email, phoneNumber, address, password } = req.body;

        if (!fullName || !email || !phoneNumber || !address || !password) {
            return res.status(400).json({ message: "All fields are required", isError: true });
        }

        const isUserExist = await Users.findOne({ email });
        if (isUserExist) {
            return res.status(400).json({ message: "User already registered", isError: true });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const uid = getRandomID();

        const newUser = new Users({ uid, fullName, email, phoneNumber, address, password: hashedPassword });

        await newUser.save();
        res.status(200).json({ message: "Account created successfully", isError: false });

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

// ==========================================
// 2. LOGIN ROUTE (Upgraded with Role & Response fixed)
// ==========================================
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required", isError: true });
        }

        const user = await Users.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "User not found", isError: true });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: "Invalid credential", isError: true });
        }

        if (user.status === "inactive") {
            return res.status(400).json({ message: "Your account has been deactivated", isError: true });
        }


        const token = jwt.sign(
            { uid: user.uid, role: user.role },
            process.env.JWT_SECRET || "tomato_secret_key_123",
            { expiresIn: "1d" }
        );


        res.status(200).json({ message: "User logged in successfully", token, user: { fullName: user.fullName, email: user.email, role: user.role }, isError: false });

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

// ==========================================
// 3. GET USER PROFILE ROUTE (Robust Check)
// ==========================================
router.get("/user", verifyToken, async (req, res) => {
    try {

        const userId = req.uid || req.user?.uid;

        if (!userId) {
            return res.status(400).json({ message: "Invalid user identifier in token", isError: true });
        }

        const user = await Users.findOne({ uid: userId }).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found in database", isError: true });
        }

        res.status(200).json({
            message: "User profile fetched successfully",
            user: {
                fullName: user.fullName,
                email: user.email,
                role: user.role || "CUSTOMER",
                phoneNumber: user.phoneNumber || "Not Provided",
                address: user.address || "No Address Added",
                createdAt: user.createdAt
            },
            isError: false
        });
    } catch (error) {
        console.log("Profile Fetch Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

// ==========================================
// 4. UPDATE USER PROFILE ROUTE
// ==========================================
router.put("/update-profile", verifyToken, async (req, res) => {
    try {
        const userId = req.uid || req.userId;
        if (!userId) {
            return res.status(400).json({ message: "Invalid user identifier in token", isError: true });
        }

        const { fullName, phoneNumber, address } = req.body;

        if (!fullName || !phoneNumber || !address) {
            return res.status(400).json({ message: "All fields are required", isError: true });
        }

        const updatedUser = await Users.findOneAndUpdate(
            { uid: userId },
            { fullName, phoneNumber, address },
            { new: true }
        ).select("-password");

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found in database", isError: true });
        }

        res.status(200).json({
            message: "Profile updated successfully",
            user: {
                fullName: updatedUser.fullName,
                email: updatedUser.email,
                role: updatedUser.role || "CUSTOMER",
                phoneNumber: updatedUser.phoneNumber || "Not Provided",
                address: updatedUser.address || "No Address Added",
                createdAt: updatedUser.createdAt
            },
            isError: false
        });
    } catch (error) {
        console.log("Profile Update Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

// ==========================================
// 5. GET ALL USERS ROUTE (Super Admin Only)
// ==========================================
router.get("/users", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const users = await Users.find({}).select("-password").sort({ createdAt: -1 });
        res.status(200).json({
            message: "All users retrieved successfully",
            users,
            isError: false
        });
    } catch (error) {
        console.log("Get Users Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

const Orders = require("../models/order");
const menuitems = require("../models/menuitems");

// ==========================================
// 6. GET DASHBOARD STATS ROUTE
// ==========================================
router.get("/dashboard-stats", verifyToken, async (req, res) => {
    try {
        const totalUsers = await Users.countDocuments();
        const activeUsers = await Users.countDocuments({ status: "active" });
        const inactiveUsers = await Users.countDocuments({ status: "inactive" });

        const totalOrders = await Orders.countDocuments();
        const revenueResult = await Orders.aggregate([
            { $match: { status: { $ne: 'Cancelled' } } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);
        const totalRevenue = revenueResult[0]?.total || 0;
        const activeMenuItems = await menuitems.countDocuments({ status: "In Stock" });

        const recentOrders = await Orders.find().sort({ createdAt: -1 }).limit(5);

        res.status(200).json({
            message: "Dashboard stats retrieved successfully",
            stats: {
                totalUsers,
                activeUsers,
                inactiveUsers,
                totalOrders,
                totalRevenue,
                activeMenuItems,
                recentOrders
            },
            isError: false
        });
    } catch (error) {
        console.log("Dashboard Stats Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});


module.exports = router;