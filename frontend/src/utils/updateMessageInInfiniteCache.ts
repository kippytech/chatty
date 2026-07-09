import type { InfiniteData } from "@tanstack/react-query";
import type { Message } from "../services/messageService";

export interface MessagesPage {
    messages: Message[];
    nextCursor?: string;
    hasNext: boolean;
}

export function updateMessageInInfiniteCache(
    oldData: InfiniteData<MessagesPage> | undefined,
    updatedMessage: Message
): InfiniteData<MessagesPage> | undefined {
    if (!oldData) return oldData;

    return {
        ...oldData,
        pages: oldData.pages.map(page => ({
            ...page,
            messages: page.messages.map(message =>
                message._id === updatedMessage._id
                    ? updatedMessage
                    : message
            ),
        })),
    };
}