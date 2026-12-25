import jwt from 'jsonwebtoken'; // Make sure this is imported at the top of the file

export const isAuth = async (req, res, next) => {
    try {
        // 1. Extract token from cookies
        const { token } = req.cookies || {};

        if (!token) {
            return res.status(401).json({ message: "Access denied. Token missing." });
        }

        // 2. Verify token (will throw an error if expired or altered)
        const verifyToken = jwt.verify(token, process.env.JWT_SECRET); 

        if (!verifyToken) {
            return res.status(401).json({ message: "Invalid token." });
        }

        // 3. Attach decoded payload (e.g., user id) to the request object
        req.userId =verifyToken.userId

        // 4. Pass execution to the next function/route
        next();
        
    } catch (error) {
        // Catches expired or malformed token errors
        return res.status(401).json({ message: `Authentication failed: ${error.message}` });
    }
};

export default isAuth;
