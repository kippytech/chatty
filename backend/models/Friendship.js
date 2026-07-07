import mongoose from "mongoose"

const friendshipSchema = new mongoose.Schema({
    requester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    }
}, {timestamps: true});

//This unique index only prevents duplicates in one direction.
friendshipSchema.index({requester: 1, recipient: 1}, {unique: true});

export default mongoose.model("Friendship", friendshipSchema);

// BELOW IS A BETTER SOLUTION

// import mongoose from "mongoose";

// const friendshipSchema = new mongoose.Schema(
//     {
//         user1: {
//             type: mongoose.Schema.Types.ObjectId,
//             ref: "User",
//             required: true,
//         },
//         user2: {
//             type: mongoose.Schema.Types.ObjectId,
//             ref: "User",
//             required: true,
//         },
//     },
//     { timestamps: true }
// );

// friendshipSchema.index(
//     { user1: 1, user2: 1 },
//     { unique: true }
// );

// export default mongoose.model("Friendship", friendshipSchema);

// USAGE

// const [user1, user2] = [
//     userId.toString(),
//     friend._id.toString(),
// ].sort();

// await Friendship.create({
//     user1,
//     user2,
// });

// const friendship = await Friendship.findOne({
//     user1,
//     user2,
// });