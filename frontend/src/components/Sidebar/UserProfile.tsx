import { CircleUserRound, LogOut } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { useQueryClient } from "@tanstack/react-query";
import { authService } from "../../services/authService";
import { useNavigate } from "react-router";
import { useConversationStore } from "../../stores/conversationStore";
import { useConversationsContext } from "../../contexts/ConversationsContext";

const UserProfile: React.FC = () => {
    const { user, logout } = useAuthStore();
    const { conversations } = useConversationsContext()
    const navigate = useNavigate();
    //const {selectedConversation, setSelectedConversation} = useConversationStore();
    const {selectedConversationId, setSelectedConversationId} = useConversationStore();
    const selectedConversation = conversations.find(
        c => c.conversationId === selectedConversationId
    );

    const queryClient = useQueryClient();

    const logoutUser = async () => {
        await authService.logout();
        logout();
        //queryClient.setQueryData(["auth"], null);
        queryClient.removeQueries({ queryKey: ["auth"] });
        //await queryClient.removeQueries();

        if (selectedConversation) {
            setSelectedConversationId(null);
        }

        return navigate('/auth');
    }

    return <div className="p-4 border-t border-gray-200 flex items-center space-x-3">
        {/* <img src="https://avatar.iran.liara.run/public" alt="User" className="size-10 rounded-full object-cover" /> */}
        <div className="flex size-10 items-center justify-center rounded-full bg-gray-200">
            <CircleUserRound className="size-8 text-gray-500" />
        </div>
        <div className="flex-1 min-w-0">
            <h2 className="font-semibold truncate text-sm">{user?.username} ({user?.connectCode})</h2>
            {/* {selectedConversation?.friend.online ?
                <p className="text-xs text-green-500">Online</p> :
                <p className="text-xs text-gray-500">Offline</p>} */}
        </div>
        <button onClick={() => logoutUser()} className="text-gray-500 hover:text-gray-700 cursor-pointer">
            <LogOut className="size-[16px]"/>
        </button>
    </div>
}

export default UserProfile;