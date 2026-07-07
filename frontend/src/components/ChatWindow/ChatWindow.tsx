import { useConversationStore } from "../../stores/conversationStore";
import ChatHeader from "./ChatHeader";
import ChatPlaceholder from "./ChatPlaceholder";
import MessageInput from "./MessageInput";
import MessageList from "./MessageList";

const ChatWindow: React.FC = () => {
    //const {selectedConversation} = useConversationStore();
    const {selectedConversationId} = useConversationStore();

    return <div className="min-h-screen max-h-screen w-full bg-white flex flex-col justify-between">
        {selectedConversationId && <ChatHeader />}
        {selectedConversationId && <MessageList />}
        {!selectedConversationId && <ChatPlaceholder />}
        {selectedConversationId && <MessageInput />}
    </div>
}

export default ChatWindow;