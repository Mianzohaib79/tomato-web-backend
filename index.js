const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./config/db");
const authRouter = require("./routes/auth");
const orderRouter = require("./routes/order");
const menuRouter = require('./routes/menuitems');
const analyticsRoutes = require('./routes/analytics');
const cartRouter = require("./routes/cart");
const categoryRouter = require("./routes/category");

const app = express();
const PORT = process.env.PORT || 8000;

// Middlewares
app.use(express.json());
app.use(cors());

// Database Connect
connectDB();

// Routes
app.use("/api/auth", authRouter);
app.use("/api/order", orderRouter);
app.use('/api/menu', menuRouter);
app.use('/api/cart', cartRouter);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/category', categoryRouter);
// Test Route
app.get("/", (req, res) => {
    res.send("Tomato Backend Server is Running Smoothly!");
});

// App Listen
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Server is running on port:${PORT}`);
    });
}

module.exports = app;