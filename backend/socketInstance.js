let io;

export function setIO(socketIO) {
    io = socketIO;
}

export function getIO() {
    if (!io) {
        throw new Error("Socket.IO has not been initialized.");
    }

    return io;
}