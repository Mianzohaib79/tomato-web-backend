// backend/routes/analytics.js
const router = require('express').Router();
const Orders = require('../models/order');
const Users = require('../models/auth');
const { verifyToken } = require('../middlewares/auth');

router.get('/dashboard-stats', verifyToken, async (req, res) => {
    try {
        const allOrders = await Orders.find();
        const totalUsers = await Users.countDocuments();

        let totalRevenue = 0;
        let deliveredOrders = 0;

        const dishSalesMap = {};
        const weeklyRevenue = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
        const daysArray = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];


        const paymentMap = { 'Cash on Delivery': 0, 'Online Payment': 0 };
        const monthlyStatsMap = {};
        const monthsArray = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        allOrders.forEach(order => {
            const orderDate = new Date(order.createdAt);
            const monthName = monthsArray[orderDate.getMonth()];


            if (!monthlyStatsMap[monthName]) {
                monthlyStatsMap[monthName] = { month: monthName, Delivered: 0, Cancelled: 0 };
            }


            if (order.status === 'Delivered') {
                monthlyStatsMap[monthName].Delivered += 1;
                totalRevenue += order.totalAmount || 0;
                deliveredOrders++;


                const dayName = daysArray[orderDate.getDay()];
                if (weeklyRevenue[dayName] !== undefined) {
                    weeklyRevenue[dayName] += order.totalAmount || 0;
                }
            } else if (order.status === 'Cancelled') {
                monthlyStatsMap[monthName].Cancelled += 1;
            }


            if (paymentMap[order.paymentMethod] !== undefined) {
                paymentMap[order.paymentMethod] += 1;
            }


            if (order.items && Array.isArray(order.items)) {
                order.items.forEach(item => {
                    if (dishSalesMap[item.name]) {
                        dishSalesMap[item.name] += item.quantity;
                    } else {
                        dishSalesMap[item.name] = item.quantity;
                    }
                });
            }
        });


        const formattedWeekly = Object.keys(weeklyRevenue).map(day => ({
            day,
            revenue: weeklyRevenue[day]
        }));

        const formattedDishes = Object.keys(dishSalesMap).map(name => ({
            name,
            value: dishSalesMap[name]
        }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);


        const formattedMonthly = Object.values(monthlyStatsMap);
        const formattedPayments = Object.keys(paymentMap).map(method => ({
            name: method,
            value: paymentMap[method]
        }));

        res.status(200).json({
            success: true,
            stats: {
                totalRevenue,
                totalOrders: allOrders.length,
                totalUsers,
                conversionRate: allOrders.length > 0 ? ((deliveredOrders / allOrders.length) * 100).toFixed(1) : 0
            },
            weeklySales: formattedWeekly,
            dishSales: formattedDishes.length > 0 ? formattedDishes : [{ name: 'No Sales Yet', value: 0 }],

            monthlyStats: formattedMonthly.length > 0 ? formattedMonthly : [{ month: 'No Data', Delivered: 0, Cancelled: 0 }],
            paymentStats: formattedPayments
        });

    } catch (err) {
        console.error("Analytics Route Error:", err);
        res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
});

module.exports = router;