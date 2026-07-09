import { useState } from "react";
import { useDeleteMessageMutation, useEditMessageMutation } from "../../hooks/useMessageMutations";
import type { Message } from "../../services/messageService";
import { useAuthStore } from "../../stores/authStore";
import { CircleAlert, CircleUserRound, MoreVertical } from "lucide-react";

type MessageItemProps = Message & {
    conversationId?: string;
};


const MessageItem: React.FC<MessageItemProps> = ({
    _id,
    sender,
    content,
    read,
    createdAt,
    conversation,
    editedAt,
    deleted,
    deletedAt,
    failed
}) => {
    const editMutation = useEditMessageMutation();
    const deleteMutation = useDeleteMessageMutation();

    const [isEditing, setIsEditing] = useState(false);
    const [editedContent, setEditedContent] = useState(content);
    const [showMenu, setShowMenu] = useState(false);

    const { user } = useAuthStore();
    const userIsSender = sender._id === user?.id;

    const created = new Date(createdAt);
    const now = new Date();

    const diffInMs = now.getTime() - created.getTime();
    const diffInDays = diffInMs /  (1000 * 60 * 60 * 24);

    const time = created.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    })    

    const date = created.toLocaleDateString([], {
        year: "numeric",
        month: "short",
        day: "numeric"
    })

    const displayTime = diffInDays > 1 ? `${date} ${time}` : time;

    // if (userIsSender) {
    //     return <div className="flex justify-end mb-4">
    //         <div className="bg-sky-500 text-white p-3 max-w-xs lg:max-w-md rounded-2xl">
    //             <p className="text-sm">{content}</p>
    //             <span className="text-xs flex items-center gap-1 text-blue-100 mt-1">{displayTime}</span>
    //         </div>
    //     </div>
    // }

    const handleSave = () => {
        editMutation.mutate({
            conversationId: conversation,
            messageId: _id,
            content: editedContent,
        },
        {
            onSuccess: () => {
                setIsEditing(false);
            },
        }
    );

        //setIsEditing(false);
    };

    const handleDelete = () => {
        if (!confirm("Delete this message?")) return;

        deleteMutation.mutate({
            conversationId: conversation,
            messageId: _id,
        });
    };

    if (userIsSender) {
        return (
            <div className="flex justify-end mb-4">
                <div className="relative">
                    {!deleted && (
                        <>
                            <button
                                onClick={() => setShowMenu(prev => !prev)}
                                className="absolute -left-10 top-2 rounded p-1 text-gray-400 hover:text-gray-600"
                            >
                                <MoreVertical size={18} />
                            </button>

                            {showMenu && (
                                <div className="absolute right-full top-0 mr-2 w-32 rounded-lg border bg-white shadow-lg z-10">
                                    <button
                                        onClick={() => {
                                            setShowMenu(false);
                                            setIsEditing(true);
                                        }}
                                        className="block w-full px-4 py-2 text-left hover:bg-gray-100"
                                    >
                                        Edit
                                    </button>

                                    <button
                                        onClick={() => {
                                            setShowMenu(false);
                                            handleDelete();
                                        }}
                                        className="block w-full px-4 py-2 text-left text-red-600 hover:bg-gray-100"
                                    >
                                        Delete
                                    </button>
                                </div>
                            )}
                        </>
                    )}

                    <div className="bg-sky-500 text-white p-3 max-w-xs lg:max-w-md rounded-2xl">
                        {isEditing ? (
                            <>
                                <textarea
                                    value={editedContent}
                                    onChange={(e) => setEditedContent(e.target.value)}
                                    className="w-full rounded bg-white p-2 text-sm text-black resize-none"
                                    rows={3}
                                />

                                <div className="mt-2 flex justify-end gap-2">
                                    <button
                                        onClick={() => {
                                            setEditedContent(content);
                                            setIsEditing(false);
                                        }}
                                        className="rounded px-3 py-1 text-xs bg-gray-300 text-black"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        onClick={handleSave}
                                        disabled={
                                            editMutation.isPending ||
                                            editedContent.trim() === "" ||
                                            editedContent.trim() === content
                                        }
                                        className="rounded px-3 py-1 text-xs bg-white text-sky-600 disabled:opacity-50"
                                    >
                                        Save
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="text-sm">
                                    {deleted ? "This message was deleted" : content}
                                </p>

                                {failed && !deleted && (
                                    <span className="text-xs text-red-500 flex items-center gap-1 mt-1">
                                        <CircleAlert size={12} />
                                        Failed to send
                                    </span>
                                )}

                                {editedAt && !deleted && (
                                    <p className="text-xs italic mt-1 opacity-80">
                                        (edited)
                                    </p>
                                )}
                            </>
                        )}
                        {/* <p className="text-sm">
                            {deleted ? "This message was deleted" : content}
                        </p>

                        {editedAt && !deleted && (
                            <p className="text-xs italic mt-1 opacity-80">
                                (edited)
                            </p>
                        )} */}

                        <span className="text-xs mt-1 block text-blue-100">
                            {displayTime}
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    return <div className="flex mb-4">
        <div className="flex size-10 items-center justify-center rounded-full bg-gray-200">
            <CircleUserRound className="size-8 text-gray-500" />
        </div>
        {/* <img 
            src="https://avatar.iran.liara.run/public"
            alt={sender.username}
            className="size-8 rounded-full object-cover mr-2"
        /> */}
        <div className="bg-white p-3 max-w-xs lg:max-w-md rounded-2xl">
            <p className="text-sm">{content}</p>
            <span className="text-xs text-gray-500 flex items-center gap-1 text-blue-100 mt-1">{displayTime}</span>
        </div>
    </div>
}

export default MessageItem;