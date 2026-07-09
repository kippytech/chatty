import apiClient from "../utils/apiClient";

// export type Message = {
//     _id: string;
//     conversation: string;
//     sender: {
//         _id: string;
//         username: string;
//     };
//     content: string;
//     read: boolean;
//     createdAt: string;
// }
export type Message = {
    _id: string;
    conversation: string;
    sender: {
        _id: string;
        username: string;
    };
    content: string;
    read: boolean;
    createdAt: string;
    editedAt: string | null;
    deleted: boolean;
    deletedAt: string | null;

    clientId?: string; // Optional clientId for optimistic updates
    pending?: boolean; // Optional pending flag for optimistic updates
    failed?: boolean;
};

export interface MessagesResponse {
    messages: Message[],
    nextCursor: string | undefined,
    hasNext: boolean
}

export const messageService = {
    fetchMessages: async (conversationId: string, cursor?: string): Promise<MessagesResponse> => {
        const result = await apiClient.get(`/conversations/${conversationId}/messages`, {
            params: {
                cursor,
            }
        })
        return result.data;
    },

    editMessage: async (
        messageId: string,
        content: string
    ) => {
        const result = await apiClient.patch(
            `/messages/${messageId}`,
            { content }
        );

        return result.data;
    },

    deleteMessage: async (
        messageId: string
    ) => {
        const result = await apiClient.delete(
            `/messages/${messageId}`
        );

        return result.data;
    },
}