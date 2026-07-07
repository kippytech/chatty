import { useEffect, useRef, useState, type RefObject } from "react";
import { useSocketContext } from "../contexts/SocketContext";

const isNearBottom = (containerRef: RefObject<HTMLDivElement | null>) => {
    if (!containerRef.current) return false;

    const {scrollTop, scrollHeight, clientHeight} = containerRef.current;
    return scrollTop + clientHeight >= scrollHeight - 100;
}

const TYPING_TIMEOUT = 3000;

export function useTypingListen(
    friendId: string | undefined,
    containerRef: RefObject<HTMLDivElement | null>
) {
    const { socket } = useSocketContext();
    const [isTyping, setIsTyping] = useState(false);

    //added
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!socket || !friendId) return;

        const handleTyping = (payload: {userId: string; isTyping: boolean}) => {
            // added
            if (payload.userId !== friendId) return;

            // setIsTyping(payload.isTyping);   
            // const wasNearBottom = isNearBottom(containerRef);
            
            // if (payload.isTyping && wasNearBottom) {
            //     setTimeout(() => {
            //         if (!containerRef.current) return;
            //         containerRef.current.scrollTo({
            //             top: containerRef.current.scrollHeight,
            //             behavior: 'smooth'
            //         })
            //     }, 0)
            if (payload.isTyping) {
                setIsTyping(true);

                if (typingTimeoutRef.current) {
                    clearTimeout(typingTimeoutRef.current);
                }

                typingTimeoutRef.current = setTimeout(() => {
                    setIsTyping(false);
                }, TYPING_TIMEOUT);

                if (isNearBottom(containerRef)) {
                    setTimeout(() => { // or use requestAnimationFrame(() --> "Run this right before the browser paints the next frame." vs Run this on the next turn of the event loop
                        containerRef.current?.scrollTo({
                            top: containerRef.current.scrollHeight,
                            behavior: "smooth",
                        });
                    }, 0);
                }
            } else {
                setIsTyping(false);

                if (typingTimeoutRef.current) {
                    clearTimeout(typingTimeoutRef.current);
                    typingTimeoutRef.current = null;
                }
            }
        }

        socket.on("conversation:update-typing", handleTyping);
        
        return () => {
            socket.off("conversation:update-typing", handleTyping);

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        }

    }, [socket, friendId])

    return {
        isTyping,
    }
}