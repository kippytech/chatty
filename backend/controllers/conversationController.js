import Conversation from "../models/Conversation.js"
import Friendship from "../models/Friendship.js"
import User from "../models/User.js"
import RedisService from "../services/RedisService.js";

class ConversationController {
    static async checkConnectCode(req, res) {
        try {
            const userId = req.user._id;
            const { connectCode } = req.query;

            const friend = await User.findOne({ connectCode });

            if (!friend || friend._id.toString() === userId.toString()) { // friend._id.equals(userId)
                return res.status(400).json({message: "Invalid connect ID"});
            }

            const existingFriendship = await Friendship.findOne({
                $or: [
                    {requester: userId, recipient: friend._id},
                    {requester: friend._id, recipient: userId},
                ],
            })

            if (existingFriendship) {
                return res.status(400).json({message: "Friendship already exists"})
            }

            res.status(204).json({
                //success: true,
                message: "Connect ID is valid"
            });

        } catch (error) {
            console.error("Error checking connect code", error);
            res.status(500).json({message: 'Internal server error'})
        }
    }

    static async getConversations(req, res) {
        try {
            const userId = req.user._id;

            // Stage 1: Find all my friends
            const friendships = await Friendship.find({
                $or: [
                    {requester: userId},
                    {recipient: userId},
                ],
            }).populate([
                {path: 'requester', select: 'id fullName username connectCode'},
                {path: 'recipient', select: 'id fullName username connectCode'},
            ]).lean();

            if (!friendships.length) {
                return res.json({data: []});
            }

            // Stage 2: Extract friend IDs
            const friendIds = friendships.map((friend) =>
                friend.requester._id.toString() === userId.toString() ?
                    friend.recipient._id.toString() : friend.requester._id.toString()
            )

            // Stage 3: Find conversations
            const conversations = await Conversation.find({
                participants: {
                    $all: [userId],
                    $in: friendIds,
                    $size: 2,
                }
            })

            // Stage 4: Build a lookup table  --> O(1) instead of O(n) for each friend, we can use a Map to store conversations by friend ID
            const conversationsMap = new Map();
            //conversations.forEach((conversation) => {
            for (const conversation of conversations) { // better for async/await, break, continue, etc.
                const friendId = conversation.participants.find(p => p.toString() !== userId.toString());
                // conversationsMap.set(friendId._id.toString(), conversation);
                conversationsMap.set(friendId.toString(), conversation);
            }

            // Stage 5: Build the response
            // create conversations response data
            const conversationsData = await Promise.all(
                friendships.map(async (friendship) => {
                    const isRequester = friendship.requester._id.toString() === userId.toString();
                    const friend = isRequester ? friendship.recipient : friendship.requester;

                    const conversation = conversationsMap.get(friend._id.toString());

                    // Stage 5B: Get online status for all friends in one go
                    const onlineUsers = await RedisService.getUsersOnlineStatus(friendIds);

                    return {
                        conversationId: conversation.id,
                        lastMessage: conversation.lastMessagePreview || null,
                        unreadCounts: {
                            [friendship.requester._id.toString()]: conversation.unreadCounts.get(friendship.requester._id.toString()) ?? 0, // default to 0 if no key exists
                            [friendship.recipient._id.toString()]: conversation.unreadCounts.get(friendship.recipient._id.toString()) ?? 0,
                        },
                        friend: {
                            id: friend._id.toString(),
                            username: friend.username,
                            fullName: friend.fullName,
                            connectCode: friend.connectCode,
                            online: onlineUsers.has(friend._id.toString()) //await RedisService.isUserOnline(friend._id.toString()),
                        }
                    }
                })
            )

            res.json({data: conversationsData});


        } catch (error) {
            console.error("Error fetching conversations", error);
            res.status(500).json({message: 'Internal server error'})
        }
    }
}
export default ConversationController;