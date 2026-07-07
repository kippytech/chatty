import Message from "../models/Message.js"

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
}

export default MessageController;