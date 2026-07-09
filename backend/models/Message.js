import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    conversation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
        required: true,
        //index: true,
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        //index: true,
    },
    content: {
        type: String,
        required: true,
        trim: true,
    },
    read: {
        type: Boolean,
        default: false,
        //index: true
    },
    editedAt: Date,
    deleted: {
        type: Boolean,
        default: false,
    },
    deletedAt: Date,
}, { timestamps: true})

messageSchema.index({conversation: 1, createdAt: -1, _id: -1}); //can add _id: -1 to make pagination more deterministic
messageSchema.index({sender: 1, createdAt: -1});

// TAKE EVERYTHING OUT OF THE POST SAVE HOOK AND PUT IT IN THE SOCKET HANDLER. WE WANT TO AVOID SIDE EFFECTS IN THE MODEL.

// messageSchema.post("save", async function (doc) {
//     try {
//         const Conversation = mongoose.model("Conversation");

//         const preview = {
//             content: doc.content,
//             timestamp: doc.createdAt,
//         }

//         await Conversation.findByIdAndUpdate(doc.conversation, {
//             lastMessage: doc._id,
//             lastMessagePreview: preview
//         })
//     } catch (error) {
//         console.error("Eror updating conversation after message save", error);
//     }
// });

export default mongoose.model("Message", messageSchema)