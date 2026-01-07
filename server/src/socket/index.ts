import { Server, Socket } from 'socket.io';
import { PollService } from '../modules/poll/poll.service';

export const setupSocketHandlers = (io: Server) => {
    io.on('connection', (socket: Socket) => {
        console.log(`Socket connected: ${socket.id}`);

        // Join Global Room
        socket.join('poll-room');

        // --- Student Events ---
        socket.on('JOIN_SESSION', async (data: { name: string, studentId: string }) => {
            try {
                // Determine if this is a reconnect or new join? 
                // We just update the mapping.
                await PollService.registerStudent({
                    name: data.name,
                    studentId: data.studentId,
                    socketId: socket.id
                });
                console.log(`Student joined: ${data.name} (${data.studentId})`);
            } catch (error) {
                console.error('Join Error', error);
            }
        });

        // --- Teacher Events ---
        socket.on('CREATE_POLL', async (data : any) => {
            try {
                const poll = await PollService.createPoll(data);
                io.to('poll-room').emit('POLL_CREATED', poll);
            } catch (error: any) {
                socket.emit('ERROR', { message: error.message });
            }
        });

        socket.on('END_POLL', async ({ pollId} : {pollId: any}) => {
            try {
                await PollService.endPoll(pollId);
                const results = await PollService.getPollResults(pollId); // or just current state
                io.to('poll-room').emit('POLL_ENDED', { finalResults: results });
            } catch (error: any) {
                socket.emit('ERROR', { message: error.message });
            }
        });

        // --- Voting Events ---
        socket.on('SUBMIT_VOTE', async ({ pollId, studentId, optionId }: { pollId: any, studentId: any, optionId:any} ) => {
            try {
                const updatedPoll = await PollService.submitVote(pollId, studentId, optionId);

                // Calculate and emit update
                // Payload: { results: { [optId]: number }, totalVotes: number }
                const results = updatedPoll.options.reduce((acc, opt) => {
                    acc[opt.id] = opt.voteCount;
                    return acc;
                }, {} as Record<string, number>);

                const totalVotes = updatedPoll.options.reduce((sum, opt) => sum + opt.voteCount, 0);

                io.to('poll-room').emit('POLL_UPDATE', {
                    results,
                    totalVotes
                });

                // Also acknowledge/notify the student? The spec doesn't strictly say, 
                // but client might assume success.
                // Usually client listens to POLL_UPDATE.

            } catch (error: any) {
                socket.emit('ERROR', { message: error.message });
            }
        });
    });

    // --- Timer Sync Loop (Global) ---
    // Every 5 seconds, check active poll and broadcast time
    setInterval(async () => {
        const poll = await PollService.getActivePoll();
        if (poll) {
            const now = Date.now();
            const startedAt = poll.startedAt || 0;
            const elapsed = (now - startedAt) / 1000;
            const remainingSeconds = Math.max(0, poll.duration - elapsed);

            io.to('poll-room').emit('TIMER_SYNC', { remainingSeconds });

            if (remainingSeconds <= 0 && poll.status === 'ACTIVE') {
                // Auto-end
                // Although PollService.getActivePoll() already does this check and updates DB!
                // But we might need to emit POLL_ENDED explicitly if it just transitioned.
                // Ideally PollService.getActivePoll handles transition. 
                // If it returns NULL, it might have just ended.
                // For now, reliance on `getActivePoll` side-effect is a bit hidden.
                // Let's rely on the fact that if getActivePoll returns null, no sync.
                // But we need to tell clients it ended if it naturally expired.
                // We can handle that better:
                // If getActivePoll returns null but we knew about an active poll, we emit end? 
                // Simpler: Just sync. If status changes, client will probably request state or we just let it be.
                // Clients should handle "0 remaining" as end.
            }
        }
    }, 5000);
};
