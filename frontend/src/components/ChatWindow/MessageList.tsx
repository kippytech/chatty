import { useEffect, useLayoutEffect, useRef } from "react";
import { useMessages } from "../../hooks/useMessages";
import { useConversationStore } from "../../stores/conversationStore";
import MessageItem from "./MessageItem";
import { useAuthStore } from "../../stores/authStore";
import { useSocketContext } from "../../contexts/SocketContext";
import { useMessageListen } from "../../hooks/useMessageListen";
import { useTypingListen } from "../../hooks/useTypingListen";
import TypingIndicator from "./TypingIndicator";
import { useConversationsContext } from "../../contexts/ConversationsContext";

const MessageList: React.FC = () => {
    const { conversations } = useConversationsContext()
    //const { selectedConversation } = useConversationStore();
    const { selectedConversationId } = useConversationStore();
    const selectedConversation = conversations.find(
        c => c.conversationId === selectedConversationId
    );
    
    const { user } = useAuthStore();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const {
        data, 
        isLoading,
        handleLoadMore,
        isFetchingNextPage,
        hasNextPage
    } = useMessages(selectedConversation?.conversationId, containerRef);
    const { socket } = useSocketContext();
    const previousConversationIdRef = useRef<string | null>(null);

    const allMessages = data?.pages.slice().reverse().flatMap((page) => page.messages) ?? [];

    const isNearBottomRef = useRef(true);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleScroll = () => {
            isNearBottomRef.current =
                container.scrollTop + container.clientHeight >=
                container.scrollHeight - 10;
        };

        container.addEventListener("scroll", handleScroll);

        // Initialize the value
        handleScroll();

        return () => {
            container.removeEventListener("scroll", handleScroll);
        };
    }, []);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const lastMessage =
            data?.pages[0]?.messages[data.pages[0].messages.length - 1];

        if (!lastMessage) return;

        const isMine = lastMessage.sender._id === user?.id;

        if (isMine || isNearBottomRef.current) {
            container.scrollTo({
                top: container.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [
        data?.pages[0]?.messages[data.pages[0].messages.length - 1]?._id,
        user?.id,
    ]);

    // useLayoutEffect(() => {
    //     if (!containerRef.current || !data) return;

    //     containerRef.current.scrollTo({
    //         top: containerRef.current.scrollHeight,
    //         behavior: "smooth",
    //     });
    // }, [
    //     data?.pages[0]?.messages[data.pages[0].messages.length - 1]?._id,
    // ]);

    useEffect(() => {
        if (!selectedConversation?.conversationId) return;

        if (data?.pages.length && previousConversationIdRef.current !== selectedConversation.conversationId) {
            setTimeout(() => {
                if (containerRef.current) {
                    containerRef.current.scrollTop = containerRef.current.scrollHeight;
                }
            }, 0)

            previousConversationIdRef.current = selectedConversation.conversationId;
        }

        socket?.emit("conversation:mark-as-read", {
            conversationId: selectedConversation?.conversationId,
            //userId: user?.id,  //server will get userId from the token, so no need to send it
            friendId: selectedConversation?.friend.id,
        })

    }, [data, selectedConversation, socket, user])

    useMessageListen(selectedConversation?.conversationId, selectedConversation?.friend.id, containerRef);

    const {isTyping} = useTypingListen(
        selectedConversation?.friend.id,
        containerRef
    )

    if (isLoading) {
        return <div className="relative flex-1 h-full flex items-center justify-center">
            <div className="size-10 bg-sky-100 rounded-full animate-pulse"></div>
        </div>
    }    

    return <div ref={containerRef} className="flex-1 bg-gray-50 overflow-y-auto p-4 pb-10">
        {hasNextPage && <div className="flex justify-center mb-4">
            <button
                type="button"
                className="px-2 py-1 text-xs bg-gray-300 text-white rounded-lg
                    hover:bg-gray-400 transition-colors cursor-pointer
                "
                onClick={handleLoadMore}
                disabled={isFetchingNextPage}
            >
                {isFetchingNextPage ? 'Loading...' : 'Load More'}
            </button>
        </div>}

        {allMessages.map((message) => (
            <div key={message._id}>
                <MessageItem {...message}/>
            </div>
        ))}

        {isTyping && <TypingIndicator />}
    </div>
}

export default MessageList;