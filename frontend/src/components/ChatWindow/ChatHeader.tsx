import type React from "react";
import { CircleUserRound, EllipsisVertical, X } from "lucide-react";
import { useConversationStore } from "../../stores/conversationStore";
import { useConversationsContext } from "../../contexts/ConversationsContext";

const ChatHeader: React.FC = () => {
    //const { selectedConversation, setSelectedConversation } = useConversationStore();
    const { conversations } = useConversationsContext();
    const { selectedConversationId, setSelectedConversationId } = useConversationStore();

    const selectedConversation = conversations.find(
        c => c.conversationId === selectedConversationId
    );

    return <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center space-x-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-gray-200">
                <CircleUserRound className="size-8 text-gray-500" />
            </div>
            {/* <img src="https://avatar.iran.liara.run/public" alt="User image" className="size-10 rounded-full object-cover"/> */}
            <div>
                <h2 className="font-semibold">{selectedConversation?.friend?.username}</h2>
                <p className={`${selectedConversation?.friend.online ? 'text-sm text-green-500' : 'text-sm text-gray-500'}`}>
                    {selectedConversation?.friend.online ? 'Online' : 'Offline'}
                </p>
            </div>
        </div>
        <div className="flex space-x-4">
            <button className="text-gray-500 hover:text-gray-700 cursor-pointer">
                <EllipsisVertical className="size-[16px]"/>
            </button>
            <button onClick={() => setSelectedConversationId(null)} className="sm:hidden text-gray-500 hover:text-gray-700 cursor-pointer">
                <X className="size-4"/>
            </button>
        </div>
    </div>
}

export default ChatHeader;