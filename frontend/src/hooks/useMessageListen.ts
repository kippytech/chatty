import { useEffect, useRef, type RefObject } from "react";
import { useAuthStore } from "../stores/authStore";
import { useSocketContext } from "../contexts/SocketContext";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { toast } from "sonner"
import type { Message } from "../services/messageService";
import { is } from "zod/v4/locales";
import { updateMessageInInfiniteCache, type MessagesPage } from "../utils/updateMessageInInfiniteCache";


export function useMessageListen(
    conversationId: string | undefined,
    friendId: string | undefined,
    containerRef: RefObject<HTMLDivElement | null>
) {
    const { user } = useAuthStore();    
    const { socket } = useSocketContext();
    const queryClient = useQueryClient();
    //const sound = new Audio("/pop.mp3");
    const soundRef = useRef(new Audio("/pop.mp3"));

    useEffect(() => {
        if (!conversationId || !friendId || !socket) return;

        //const handleSendMessageError = (error: {error: string}) => toast.error(error.error);

        const handleNewMessage = async (payload: {conversationId: string,  message: Message, clientId?: string}) => {
            if (payload.conversationId !== conversationId) return;
            
            queryClient.setQueryData(
                ["messages", conversationId],
                (currentData: InfiniteData<{messages: Message[], nextCursor: string, hasNext: boolean}>) => {
                    if (!currentData || !currentData.pages.length) return currentData;

                    const messages = currentData.pages.flatMap((page) => page.messages);
                    // If the server somehow sends the same MongoDB message twice
                    if (messages.some((message: Message) => message._id === payload.message._id)) return currentData;

                    // Is this replacing one of our optimistic messages?
                    const hasOptimisticMessage = payload.clientId && messages.some(
                        (message) => message.clientId === payload.clientId
                    );

                    const updatedPages = [...currentData.pages];
                    // updatedPages[0] = {
                    //     ...updatedPages[0],
                    //     messages: [...updatedPages[0].messages, payload.message]
                    // }
                    updatedPages[0] = {
                        ...updatedPages[0],
                        messages: hasOptimisticMessage
                            ? updatedPages[0].messages.map((message) =>
                                message.clientId === payload.clientId
                                    ? payload.message
                                    : message
                            )
                            : [...updatedPages[0].messages, payload.message],
                    };
                    
                    return {...currentData, pages: updatedPages}
                }
            )

            if (payload.message.sender._id !== user?.id) {
                try {
                    // sound.currentTime = 0;
                    // sound.play();
                    soundRef.current.currentTime = 0;
                    await soundRef.current.play();
                } catch (error) {
                    console.warn("Audio playback failed", error);
                }
            }

            //can use useLayoutEffect instead of setTimeout, but setTimeout is simpler and works fine here
            // setTimeout(() => {
            //     if (!containerRef.current) return;

            //     const isMine = payload.message.sender._id === user?.id;

            //     const isNearBottom = containerRef.current.scrollTop + containerRef.current.clientHeight >= containerRef.current.scrollHeight - 10;

            //     if (isMine || isNearBottom) {
            //         containerRef.current.scrollTo({
            //             top: containerRef.current.scrollHeight,
            //             behavior: "smooth",
            //         });
            //     }
            // }, 0)
        }

        socket.on("conversation:new-message", handleNewMessage);
        //socket.on("conversation:send-message:error", handleSendMessageError);

        socket.on("message:edited", (message: Message) => {
            queryClient.setQueryData<InfiniteData<MessagesPage>>(
                ["messages", message.conversation],
                old => updateMessageInInfiniteCache(old, message)
            );
        });

        socket.on("message:deleted", (message: Message) => {
            queryClient.setQueryData<InfiniteData<MessagesPage>>(
                ["messages", message.conversation],
                old => updateMessageInInfiniteCache(old, message)
            );
        });

        return () => {
            socket.off("conversation:new-message", handleNewMessage);
            socket.off("message:edited");
            socket.off("message:deleted");
           // socket.off("conversation:send-message:error", handleSendMessageError);
        }
    }, [conversationId, friendId, user, socket, queryClient])
}