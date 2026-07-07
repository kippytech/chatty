import { create } from "zustand";
import type { Conversation } from "../contexts/ConversationsContext"


// type ConversationState = {
//     selectedConversation: Conversation | null,
//     setSelectedConversation: (conversation: Conversation | null) => void;
// }

// export const useConversationStore = create<ConversationState>((set) => ({
//     selectedConversation: null,
//     setSelectedConversation: (conversation) => set({selectedConversation: conversation})
// }))

type ConversationStore = {
    selectedConversationId: string | null;

    setSelectedConversationId: (id: string | null) => void;
}

export const useConversationStore = create<ConversationStore>((set) => ({
    selectedConversationId: null,
    setSelectedConversationId: (id) => set({ selectedConversationId: id })
}));