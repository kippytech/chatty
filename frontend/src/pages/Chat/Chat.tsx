import ChatWindow from "../../components/ChatWindow/ChatWindow";
import Sidebar from "../../components/Sidebar/Sidebar";
import { ConversationsProvider } from "../../contexts/ConversationsContext";
import { SocketProvider } from "../../contexts/SocketContext";
import { useConversationStore } from "../../stores/conversationStore";
import { ChatLayout } from "./ChatLayout";

const Chat: React.FC = () => {
    // const { conversations } = useConversationsContext()
    // //const { selectedConversation } = useConversationStore();
    // const {selectedConversationId} = useConversationStore();
    //     const selectedConversation = conversations.find(
    //         c => c.conversationId === selectedConversationId
    //     );

    return <SocketProvider>
        <ConversationsProvider>
            <ChatLayout />
        </ConversationsProvider>
    </SocketProvider>
}

export default Chat;