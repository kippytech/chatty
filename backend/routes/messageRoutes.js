import express from "express"
import authMiddleware from "../middlewares/authMiddleware.js"
import MessageController from "../controllers/messageController.js"

const router = express.Router();

//router.use(authMiddleware);

router.get("/:conversationId/messages", authMiddleware, MessageController.getMessages)
router.patch(
    "/:messageId",
    authMiddleware,
    MessageController.editMessage
);
router.delete("/:messageId", authMiddleware, MessageController.deleteMessage);

export default router;