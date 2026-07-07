import ChatWindow from "../../components/ChatWindow/ChatWindow"
import Sidebar from "../../components/Sidebar/Sidebar"
import { useConversationsContext } from "../../contexts/ConversationsContext";
import { useConversationStore } from "../../stores/conversationStore";

export const ChatLayout = () => {
    const { conversations } = useConversationsContext()
    //const { selectedConversation } = useConversationStore();
    const {selectedConversationId} = useConversationStore();
    const selectedConversation = conversations.find(
        c => c.conversationId === selectedConversationId
    );
    return (
        <div className="min-h-screen flex bg-gray-100">
            <div className={`w-full sm:block sm:w-1/3 sm:max-w-[456px] min-h-screen ${selectedConversation ? 'hidden' : 'sm:block'}`}>
                <Sidebar />
            </div>
            <div className={`${selectedConversation ? 'flex' : 'hidden'} sm:flex flex-1 min-h-screen`}>
                <ChatWindow />
            </div>
        </div>
    )
}