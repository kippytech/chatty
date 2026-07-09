import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { messageService } from "../services/messageService";
import { updateMessageInInfiniteCache, type MessagesPage } from "../utils/updateMessageInInfiniteCache";

export function useEditMessageMutation() {
     const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            conversationId,
            messageId,
            content,
        }: {
            conversationId: string;
            messageId: string;
            content: string;
        }) => messageService.editMessage(messageId, content),
        onSuccess: ({ data }, variables) => {
            queryClient.setQueryData<InfiniteData<MessagesPage>>(
                ["messages", variables.conversationId],
                old => updateMessageInInfiniteCache(old, data)
            );
        },
    });
}

export function useDeleteMessageMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            conversationId,
            messageId,
        }: {
            conversationId: string;
            messageId: string;
        }) => messageService.deleteMessage(messageId),

        onSuccess: ({ data }, variables) => {
            queryClient.setQueryData<InfiniteData<MessagesPage>>(
                ["messages", variables.conversationId],
                old => updateMessageInInfiniteCache(old, data)
            );
        },
    });
}