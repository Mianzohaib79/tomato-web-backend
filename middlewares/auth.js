const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "tomato_secret_key_123";


const verifyToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Unauthorized: No token provided", isError: true });
        }

        const token = authHeader.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: Token missing", isError: true });
        }


        jwt.verify(token, JWT_SECRET, (err, decoded) => {
            if (err) {
                return res.status(401).json({ message: "Unauthorized: Invalid token", isError: true });
            }


            req.uid = decoded.uid;
            req.userId = decoded.uid;
            req.userRole = decoded.role;

            next();
        });
    } catch (error) {
        console.log("Middleware Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
};


const verifyAdmin = (req, res, next) => {

    if (req.userRole && req.userRole === "superAdmin") {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: "Access Denied: Only Super Admin can access this resource!"
        });
    }
};

module.exports = {
    verifyToken,
    verifyAdmin
};