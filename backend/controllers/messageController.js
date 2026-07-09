import Message from "../models/Message.js"
import { getIO } from "../socketInstance.js";
import Conversation from "../models/Conversation.js";
import mongoose from "mongoose";
import { getChatRoom } from "../socket/helpers.js";

class MessageController {
    static async getMessages(req, res) {
        try {
            const { conversationId } = req.params;
            const { cursor } = req.query;
            const limit = 20;

            const query = {conversation: conversationId};

            if (cursor) {
                query.createdAt = {$lt: new Date(cursor)};
            }

            // if (cursor) {
            //     query.$or = [
            //         {
            //             createdAt: {
            //                 $lt: new Date(cursor.createdAt),
            //             },
            //         },
            //         {
            //             createdAt: new Date(cursor.createdAt),
            //             _id: {
            //                 $lt: cursor._id,
            //             },
            //         },
            //     ];
            // }

            let messages = await Message.find(query)
                .sort({createdAt: -1})  //Query efficiently in descending order...can add _id: -1 to make pagination more deterministic
                .limit(limit + 1)
                .populate("sender", "username")
                .lean();

            const hasNext = messages.length > limit;

            if (hasNext) {
                messages.pop();
            }

            // cursor properties: ordered, indexed, doesn't change after creation
            const nextCursor = messages.length > 0 ? messages[messages.length - 1].createdAt.toISOString() : null;

            // for deterministic pagination

            // const last = messages[messages.length - 1];
            // const nextCursor = last
            //     ? {
            //         createdAt: last.createdAt.toISOString(),
            //         _id: last._id,
            //     }
            //     : null;

            messages = messages.reverse(); //Display messages in ascending order (good UX).

            res.json({
                messages,
                nextCursor,
                hasNext: hasNext //messages.length === limit
            })

            
        } catch (error) {
            console.error("Error fetching messages", error);
            res.status(500).json({message: "Internal server error"});
        }
    }

    static async editMessage(req, res) {
        const session = await mongoose.startSession();

        try {
            session.startTransaction();

            const { messageId } = req.params;
            const { content } = req.body;

            if (!content?.trim()) {
                await session.abortTransaction();

                return res.status(400).json({
                    message: "Content is required."
                });
            }

            const message = await Message.findById(messageId)
                .session(session);

            if (!message) {
                await session.abortTransaction();

                return res.status(404).json({
                    message: "Message not found."
                });
            }

            if (!message.sender.equals(req.user._id)) {
                await session.abortTransaction();

                return res.status(403).json({
                    message: "You can only edit your own messages."
                });
            }

            if (message.deleted) {
                await session.abortTransaction();

                return res.status(400).json({
                    message: "Deleted messages cannot be edited."
                });
            }

            message.content = content.trim();
            message.editedAt = new Date();

            await message.save({ session });

            const conversation = await Conversation.findById(
                message.conversation
            ).session(session);

            let updatedLastMessagePreview = false;

            if (conversation.lastMessage?.equals(message._id)) {
                updatedLastMessagePreview = true;
                conversation.lastMessagePreview.content = message.content;

                await conversation.save({ session });
            }

            await session.commitTransaction();

            await message.populate("sender", "username");

            const friendId = conversation.participants.find(
                id => !id.equals(req.user._id)
            );

            const room = getChatRoom(
                req.user._id.toString(),
                friendId.toString()
            );

            const io = getIO();
            //io.to(message.conversation.toString()).emit(
            io.to(room).emit(
                "message:edited",
                message.toObject()
            );

            if (updatedLastMessagePreview) {
                io.to(room).emit("conversation:update-conversation", {
                    conversationId: conversation._id,
                    lastMessage: {
                        content: message.content,
                        timestamp: message.createdAt,
                    },
                    unreadCounts: {
                        [req.user._id.toString()]: conversation.unreadCounts.get(req.user._id.toString()),
                        [friendId.toString()]: conversation.unreadCounts.get(friendId.toString()),
                    },
                });
            }

            res.json({
                data: message,
            });

        } catch (error) {
            //await session.abortTransaction();
            if (session.inTransaction()) {
                await session.abortTransaction();
            }

            console.error("Error editing message", error);

            res.status(500).json({
                message: "Internal server error"
            });

        } finally {
            await session.endSession();
        }
    }

    static async deleteMessage(req, res) {
        const session = await mongoose.startSession();

        try {
            session.startTransaction();

            const { messageId } = req.params;

            const message = await Message.findById(messageId)
                .session(session);

            if (!message) {
                await session.abortTransaction();

                return res.status(404).json({
                    message: "Message not found."
                });
            }

            if (!message.sender.equals(req.user._id)) {
                await session.abortTransaction();

                return res.status(403).json({
                    message: "You can only delete your own messages."
                });
            }

            if (message.deleted) {
                await session.abortTransaction();

                return res.status(400).json({
                    message: "Message has already been deleted."
                });
            }

            //message.content = "";
            message.content = "This message was deleted";
            message.deleted = true;
            message.deletedAt = new Date();
            message.editedAt = null; // or undefined

            await message.save({ session });

            const conversation = await Conversation.findById(
                message.conversation
            ).session(session);

            let updatedLastMessagePreview = false;

            if (conversation.lastMessage?.equals(message._id)) {
                updatedLastMessagePreview = true;
                conversation.lastMessagePreview.content = "This message was deleted";

                await conversation.save({ session });
            }

            await session.commitTransaction();

            await message.populate("sender", "username");

            const friendId = conversation.participants.find(
                id => !id.equals(req.user._id)
            );

            const room = getChatRoom(
                req.user._id.toString(),
                friendId.toString()
            );

            const io = getIO();
            //io.to(message.conversation.toString()).emit(
            io.to(room).emit(
                "message:deleted",
                message.toObject()
            );

            if (updatedLastMessagePreview) {
                io.to(room).emit("conversation:update-conversation", {
                    conversationId: conversation._id,
                    lastMessage: conversation.lastMessagePreview,
                    unreadCounts: {
                    [req.user._id.toString()]: conversation.unreadCounts.get(req.user._id.toString()),
                    [friendId.toString()]: conversation.unreadCounts.get(friendId.toString()),
                },
                });
            }

            res.json({
                //message: "Message deleted successfully.",
                data: message,
            });

        } catch (error) {
            //await session.abortTransaction();
            if (session.inTransaction()) {
                await session.abortTransaction();
            }

            console.error("Error deleting message", error);

            res.status(500).json({
                message: "Internal server error"
            });

        } finally {
            await session.endSession();
        }
    }
}

export default MessageController;