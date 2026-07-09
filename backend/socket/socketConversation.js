import Friendship from "../models/Friendship.js"
import User from "../models/User.js"
import Conversation from "../models/Conversation.js"
import Message from "../models/Message.js"

import { getChatRoom } from "./helpers.js"
import RedisService from "../services/RedisService.js"

import mongoose from "mongoose";


export const notifyConversationOnlineStatus = async (io, socket, online) => {
    try {
        const userId = socket.userId;
        const user = socket.user;

        const friendships = await Friendship.find({
            $or: [
                {requester: userId},
                {recipient: userId}
            ],
        })

        // SIDE EFFECT: Join the user to all their friends' rooms, so they can receive messages and notifications.
        friendships.forEach((friendship) => {
            const isRequester = friendship.requester._id.toString() === userId.toString();
            const friendId = isRequester ? friendship.recipient._id : friendship.requester._id;

            const room = getChatRoom(userId.toString(), friendId.toString());
            socket.join(room);

            console.log("emit:conversation:online-status");
            io.to(friendId.toString())
                .emit('conversation:online-status', {
                    friendId: userId,
                    username: user.username,
                    online,
                })
        })


    } catch (error) {
        console.error("notifyConversationOnlineStatus", error);
    }
}

export const conversationRequest = async (io, socket, data) => {
    try {
        const userId = socket.userId;
        const user = socket.user;
        const { connectCode } = data;

        const friend = await User.findOne({ connectCode });
        if (!friend) {
            socket.emit("conversation:request:error", {error: "Unable to find conversation"});
            return;
        }

        if (friend._id.toString() === userId.toString()) {
            socket.emit("conversation:request:error", {error: "Can not add yourself as a friend"});
            return;
        }

        const existingFriendship = await Friendship.findOne({
            $or: [
                {requester: userId, recipient: friend._id},
                {requester: friend._id, recipient: userId}
            ],
        })
        if (existingFriendship) {
            socket.emit("conversation:request:error", {error: "Friendship already exists"});
            return;
        }

        const friendship = await Friendship.create({
            requester: userId,
            recipient: friend._id,
        })
        
        const conversation = await Conversation.create({
            participants: [userId, friend._id.toString()]
        });

        socket.join(getChatRoom(userId, friend._id.toString()));

        const conversationData = {
            conversationId: conversation._id.toString(),
            lastMessage: null,
            unreadCounts: {
                [userId.toString()]: 0,
                [friend._id.toString()]: 0,
            },
        };

        io.to(userId.toString()).emit('conversation:accept', {
            ...conversationData,
            friend: {
                id: friend.id,
                fullName: friend.fullName,
                username: friend.username,
                connectCode: friend.connectCode,
                online: await RedisService.isUserOnline(friend._id.toString()),
            }
        })

        io.to(friend._id.toString()).emit('conversation:accept', {
            ...conversationData,
            friend: {
                id: user.id,
                fullName: user.fullName,
                username: user.username,
                connectCode: user.connectCode,
                online: await RedisService.isUserOnline(user._id.toString()),
            }
        })

    } catch (error) {
        console.error("Error conversation:request", error);
        socket.emit("conversation:request:error", {error: "Error conversation:request"})
    }
}

export const conversationRequestB = async (
    io,
    socket,
    data,
    callback
) => {
    const session = await mongoose.startSession();

    try {
        const userId = socket.userId;
        const user = socket.user;
        const { connectCode } = data;

        const friend = await User.findOne({ connectCode });

        if (!friend) {
            return callback({
                success: false,
                message: "Unable to find conversation",
            });
        }

        if (friend._id.equals(userId)) {
            return callback({
                success: false,
                message: "Cannot add yourself as a friend",
            });
        }

        // const existingFriendship = await Friendship.findOne({
        //     $or: [
        //         { requester: userId, recipient: friend._id },
        //         { requester: friend._id, recipient: userId },
        //     ],
        // });

        // if (existingFriendship) {
        //     return callback({
        //         success: false,
        //         message: "Friendship already exists",
        //     });
        // }

        //this CANONICAL OREDERING obviates the need for ABOVE, & throw the error in catch block as code === 11000
        // Don't check first. Try the operation and handle the failure.
        const [requester, recipient] =
            userId.toString() < friend._id.toString()
                ? [userId, friend._id]
                : [friend._id, userId];

        const { conversation } = await session.withTransaction(async () => {
            await Friendship.create(
                [{
                    requester,
                    recipient,
                }],
                { session }
            );

            const [conversation] = await Conversation.create(
                [{
                    //participants: [userId, friend._id],
                    participants: [requester, recipient],
                }],
                { session }
            );

            return { conversation };
        });

        //socket.join(getChatRoom(userId.toString(), friend._id.toString()));
        const room = getChatRoom(userId.toString(), friend.id.toString());

        const userSocketIds =
            await RedisService.getUserSessions(userId.toString());

        for (const socketId of userSocketIds) {
            io.sockets.sockets.get(socketId)?.join(room); 
            // io.sockets.sockets.get(socketId) returns the socket object for the given socketId
            // io.sockets is Socket.IO server's collection of sockets.
            // io.sockets.sockets is a Map where the keys are socket IDs and the values are socket objects.
        }

        const friendSocketIds =
            await RedisService.getUserSessions(friend.id.toString());

        for (const socketId of friendSocketIds) {
            io.sockets.sockets.get(socketId)?.join(room);
        }

        const conversationData = {
            conversationId: conversation.id,
            lastMessage: null,
            unreadCounts: {
                [userId.toString()]: 0,
                [friend.id]: 0,
            },
        };

        io.to(userId.toString()).emit("conversation:accept", {
            ...conversationData,
            friend: {
                id: friend.id,
                fullName: friend.fullName,
                username: friend.username,
                connectCode: friend.connectCode,
                online: await RedisService.isUserOnline(friend.id),
            },
        });

        io.to(friend.id.toString()).emit("conversation:accept", {
            ...conversationData,
            friend: {
                id: user.id,
                fullName: user.fullName,
                username: user.username,
                connectCode: user.connectCode,
                online: await RedisService.isUserOnline(user.id),
            },
        });

        callback({
            success: true,
            message: "Conversation created successfully",
        });

    } catch (error) {
        if (error?.code === 11000) {
            return callback({
                success: false,
                message: "Friendship already exists",
            });
        }
        console.error("Error conversation:request", error);

        callback({
            success: false,
            message: "Internal server error",
        });

    } finally {
        await session.endSession();
    }
};

export const conversationRequestC = async (
    io,
    socket,
    data,
    callback
) => {
    try {
        const userId = socket.userId;
        const user = socket.user;
        const { connectCode } = data;

        const friend = await User.findOne({ connectCode });

        if (!friend) {
            return callback({
                success: false,
                message: "Unable to find conversation",
            });
        }

        if (friend._id.equals(userId)) {
            return callback({
                success: false,
                message: "Cannot add yourself as a friend",
            });
        }

        const existingFriendship = await Friendship.findOne({
            $or: [
                { requester: userId, recipient: friend._id },
                { requester: friend._id, recipient: userId },
            ],
        });

        if (existingFriendship) {
            return callback({
                success: false,
                message: "Friendship already exists",
            });
        }

        await Friendship.create({
            requester: userId,
            recipient: friend._id,
        });

        const conversation = await Conversation.create({
            participants: [userId, friend._id],
        });

        socket.join(getChatRoom(userId.toString(), friend._id.toString()));

        const conversationData = {
            conversationId: conversation._id.toString(),
            lastMessage: null,
            unreadCounts: {
                [userId.toString()]: 0,
                [friend._id.toString()]: 0,
            },
        };

        io.to(userId.toString()).emit("conversation:accept", {
            ...conversationData,
            friend: {
                id: friend.id,
                fullName: friend.fullName,
                username: friend.username,
                connectCode: friend.connectCode,
                online: await RedisService.isUserOnline(friend._id.toString()),
            },
        });

        io.to(friend._id.toString()).emit("conversation:accept", {
            ...conversationData,
            friend: {
                id: user.id,
                fullName: user.fullName,
                username: user.username,
                connectCode: user.connectCode,
                online: await RedisService.isUserOnline(user._id.toString()),
            },
        });

        callback({
            success: true,
            message: "Conversation created successfully",
        });

    } catch (error) {
        console.error("Error conversation:request", error);

        callback({
            success: false,
            message: "Internal server error",
        });
    }
};

export const conversationMarkAsRead = async (io, socket, data) => {
    try {
        const {conversationId, friendId} = data;
        const userId = socket.userId;

        const friendship = await Friendship.findOne({
            $or: [
                {requester: userId, recipient: friendId},
                {requester: friendId, recipient: userId}
            ],
        })

        if (!friendship) {
            console.warn("No friendship found", { userId, friendId });
            //socket.emit("conversation:mark-as-read:error", {error: "No friendship found"})
            return;
        }

        // const conversation = await Conversation.findById(conversationId);
        // if (!conversation) {
        //     console.warn("Conversation not found", { conversationId });
        //     //socket.emit("conversation:mark-as-read:error", {error: "No conversation found"})
        //     return;
        // }        

        // conversation.unreadCounts.set(userId.toString(), 0);
        // await conversation.save();

        // atomic updates, 1 db operation instead of 2 (find + save), no Mongoose document hydration, less network traffic

        const conversation = await Conversation.findByIdAndUpdate(
            conversationId,
            {
                $set: {
                [`unreadCounts.${userId}`]: 0,
                },
            }
        );

        const room = getChatRoom(userId.toString(), friendId);
        io.to(room).emit('conversation:update-unread-counts', {
            conversationId: conversation._id.toString(),
            unreadCounts: {
                [userId.toString()]: 0,
                [friendId]: conversation.unreadCounts.get(friendId) || 0,
            }
        })

    } catch (error) {
        console.error("Error marking conversation as read", error);
        //socket.emit("conversation:mark-as-read:error", {error: "Error: conversation:mark-as-read:error"})
    }
}

export const conversationSendMessage = async (io, socket, data, callback) => {
    try {
        const { conversationId, friendId, content } = data;
        const userId = socket.userId;
        const user = socket.user;

        console.time("find friendship");
        const friendship = await Friendship.findOne({
            $or: [
                {requester: userId, recipient: friendId},
                {requester: friendId, recipient: userId}
            ],
        })
        console.timeEnd("find friendship");

        if (!friendship) {
            console.warn("No friendship found", { userId, friendId });
            //socket.emit("conversation:send-message:error", {error: "No friendship found"})
            return;
        }

        console.time("find conversation");
        const conversation = await Conversation.findById(conversationId);
        console.timeEnd("find conversation");

        if (!conversation) {
            console.warn("No conversation found", { conversationId });
            //socket.emit("conversation:send-message:error", {error: "No conversation found"})
            return;
        }
        
        let message;

        // const message = new Message({
        //     conversation: conversation.id,
        //     sender: userId,
        //     content,
        // })

        // await message.save();

        // //atomic updates (e.g. $inc) instead of manually reading and writing counters.
        // const currentUnreadCount = conversation.unreadCounts.get(friendId) || 0;
        // conversation.unreadCounts.set(friendId, currentUnreadCount + 1);
        // await conversation.save();
        
        const session = await mongoose.startSession();

        console.time("sendMessage");

        try {
            await session.withTransaction(async () => {
                [message] = await Message.create(
                    [{
                        conversation: conversation.id,
                        sender: userId,
                        content,
                    }],
                    { session }
                );
                console.time("message.save");  
                console.log("1");              
                await message.save({ session });
                console.timeEnd("message.save");

                console.time("conversation.update");
                console.log("2");
                await Conversation.updateOne(
                    { _id: conversation.id },
                    {
                        $inc: {
                            [`unreadCounts.${friendId}`]: 1,
                        },
                        $set: {
                            lastMessage: message._id,
                            lastMessagePreview: {
                                content: message.content,
                                timestamp: message.createdAt,
                            },
                        },
                    },
                    { session }
                );
                console.log("3");
                console.timeEnd("conversation.update");

                //throw new Error("Testing optimistic failure");

                // message[0] is the created document (without [message] usage)
                //return {message}
            });
        } finally {
            await session.endSession();
        }

        console.timeLog("sendMessage", "Transaction committed");
        
        const messageData = {
            _id: message.id,
            sender: {
                _id: userId.toString(),
                username: user.username,
            },
            content,
            createdAt: message.createdAt,
            read: message.read,
        }

        const updatedConversation = await Conversation.findById(conversationId);

        const room = getChatRoom(userId, friendId);

        io.to(room).emit("conversation:new-message", {
            conversationId: conversation.id,
            message: messageData,
            clientId: data.clientId,  // for optimistic UI updates, to match the message sent from the client
        });

        callback({
            success: true,
        });

        console.timeEnd("sendMessage");

        io.to(room).emit("conversation:update-conversation", {
            conversationId: conversation.id,
            lastMessage: updatedConversation.lastMessagePreview,
            unreadCounts: {
                [userId.toString()]: updatedConversation.unreadCounts.get(userId.toString()),
                [friendId]: updatedConversation.unreadCounts.get(friendId)
            },
        });        

    } catch (error) {
        console.error("Error sending message", error);
        console.error(error);
        console.error(error.stack);
        callback({
            success: false,
            error: "Failed to send message",
        });
        //socket.emit("conversation:send-message:error", {error: "Error: conversation:send-message:error"})
    }
}

export const conversationTyping = async (io, socket, data) => {
    try {
        const {friendId, isTyping} = data;
        const userId = socket.userId;

        if (userId.toString() === friendId) return;

        socket.to(friendId).emit("conversation:update-typing", {
            userId: userId.toString(),
            isTyping,
        })

    } catch (error) {
        console.error("Error sending conversation typing state", error);
    }
}