import RedisService from "./services/RedisService.js";
import { leaveAllRooms } from "./socket/helpers.js";
import { 
    conversationMarkAsRead, 
    conversationRequest, 
    conversationRequestB, 
    conversationSendMessage, 
    conversationTyping, 
    notifyConversationOnlineStatus 
} from "./socket/socketConversation.js";
import { setIO } from "./socketInstance.js";


export const initializeSocket = async (io) => {
    setIO(io);
    io.on("connection", async (socket) => {
        try {
            const user = socket.user;
            console.log("User connected", user.id);
            socket.join(user._id.toString());

            await RedisService.addUserSession(user.id, socket.id);
            console.log(
                "Sessions after connect:",
                await RedisService.getUserSessions(user.id)
            );
            await notifyConversationOnlineStatus(io, socket, true);

            // socket.on("conversation:request", (data) => conversationRequest(io, socket, data))

            //ADDED since we are using the callback option
            socket.on("conversation:request", (data, callback) => conversationRequestB(io, socket, data, callback))

            socket.on("conversation:mark-as-read", (data) => conversationMarkAsRead(io, socket, data));

            socket.on("conversation:send-message", (data, callback) => conversationSendMessage(io, socket, data, callback));

            socket.on("conversation:typing", (data) => conversationTyping(io, socket, data));

            socket.on('disconnect', async () => {


                await RedisService.removeUserSession(user.id, socket.id);
                console.log(
                    "Sessions after disconnect:",
                    await RedisService.getUserSessions(user.id)
                );

                const isOnline = await RedisService.isUserOnline(user.id);
                console.log("isOnline:", isOnline);

                if (!isOnline) {
                    await notifyConversationOnlineStatus(io, socket, false);
                    leaveAllRooms(socket);
                }
            })

        } catch (error) {
            console.error("Socket connection error", error);
            socket.emit("internal_error", {error: "Internal server error"});
        }
    })
}