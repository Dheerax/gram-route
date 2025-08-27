import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import crypto from "crypto";

const router = express.Router();

router.get("/sign", authenticateToken, (req, res) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `reports/${req.user.userId}`;

    const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
    const signature = crypto.createHash('sha1').update(paramsToSign + process.env.CLOUDINARY_API_SECRET).digest('hex');

    res.json({
        success: true,
        data: {
            apiKey: process.env.CLOUDINARY_API_KEY,
            cloudName: process.env.CLOUDINARY_CLOUD_NAME,
            timestamp: timestamp,
            signature: signature,
            folder: folder
        }
    })
})

export default router;