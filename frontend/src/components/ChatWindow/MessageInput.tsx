import { Send } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { useConversationStore } from "../../stores/conversationStore";
import { useSocketContext } from "../../contexts/SocketContext";
import { useRef, useState } from "react";
import { useConversationsContext } from "../../contexts/ConversationsContext";

const MessageInput: React.FC = () => {
    const { user } = useAuthStore();
    const { conversations } = useConversationsContext()
    //const { selectedConversation } = useConversationStore();
    const { selectedConversationId } = useConversationStore();
    const selectedConversation = conversations.find(
        c => c.conversationId === selectedConversationId
    );
    //const selectedConversation = useConversationStore(s => s.selectedConversation);
    const { socket } = useSocketContext();
    const [message, setMessage] = useState('');

    // const typingTimeoutRef = useRef<number | null>(null);
    // const isTypingRef = useRef(false);

    //grouping the related mutable values into one ref
    const typingRef = useRef({
        isTyping: false,
        timeoutId: null as ReturnType<typeof setTimeout> | null,
    });

    const emitTyping = (isTyping: boolean) => {
        if (!socket || !user || !selectedConversation) return;

        socket.emit("conversation:typing", {
            //userId: user.id,
            friendId: selectedConversation.friend.id,
            isTyping,
        })
        //isTypingRef.current = isTyping;
        typingRef.current.isTyping = isTyping;
    }

    //if (!selectedConversation) return null  // --> no need

    const handleSendMessage = () => {
        if (message.trim() === '' || !user || !socket) return;

        socket.emit("conversation:send-message", {
            conversationId: selectedConversation?.conversationId,
            //userId: user.id,
            friendId: selectedConversation?.friend.id,
            content: message.trim(),
        })

        setMessage('');

        // if (isTypingRef.current) {
        //     emitTyping(false);
        // }
        if (typingRef.current.isTyping) {
            emitTyping(false);
        }
    }

    const handleOnChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setMessage(e.target.value);

        // if (!isTypingRef.current) {
        //     emitTyping(true);
        // }
        if (!typingRef.current.isTyping) {
            emitTyping(true);
        }

        // if (typingTimeoutRef.current) {
        //     clearTimeout(typingTimeoutRef.current);
        // }

        if (typingRef.current.timeoutId) {
            clearTimeout(typingRef.current.timeoutId);
        }

        // typingTimeoutRef.current = setTimeout(() => {
        //     emitTyping(false);
        // }, 500)
        typingRef.current.timeoutId = setTimeout(() => {
            emitTyping(false);
        }, 500)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        const isDesktop = window.innerWidth >= 640; // example breakpoint

        if (isDesktop && e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();

            if (!message.trim()) return;

            handleSendMessage();
        }
    };


    return <div className="p-4 border border-gray-200 bg-white">
        <div className="flex items-center">
            <div className="flex-1">
                <textarea 
                    placeholder="Type a message..."
                    className="w-full text-sm bg-gray-100 rounded-full py-3 px-4 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                    value={message}
                    onChange={(e) => handleOnChange(e)}
                    onKeyDown={handleKeyDown}
                />
            </div>

            <div className="ml-3">
                <button
                    onClick={handleSendMessage}
                    type="button"
                    className="bg-sky-500 text-white rounded-full size-10 flex items-center justify-center hover:bg-sky-600 cursor-pointer"
                >
                    <Send className="size-[16px]"/>
                </button>
            </div>
        </div>
    </div>
}

export default MessageInput;