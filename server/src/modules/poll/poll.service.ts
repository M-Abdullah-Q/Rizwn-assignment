import { Poll, Vote, Student, IPoll } from './poll.model';
import { randomUUID } from 'crypto';

export class PollService {

    // --- Student Management ---
    static async registerStudent(data: { name: string, studentId: string, socketId: string }) {
        // Upsert student
        await Student.findOneAndUpdate(
            { id: data.studentId },
            {
                name: data.name,
                socketId: data.socketId,
                isKicked: false
            },
            { upsert: true, new: true }
        );
    }

    static async getStudent(studentId: string) {
        return await Student.findOne({ id: studentId });
    }

    static async kickStudent(studentId: string) {
        return await Student.findOneAndUpdate(
            { id: studentId },
            { isKicked: true },
            { new: true }
        );
    }


    // --- Poll Management ---
    static async createPoll(data: { question: string, options: string[], duration: number }): Promise<IPoll> {
        // Teacher rule: Ensure previous active poll is ended
        const activePoll = await Poll.findOne({ status: 'ACTIVE' });
        if (activePoll) {
            const now = Date.now();
            const endTime = (activePoll.startedAt || 0) + (activePoll.duration * 1000);
            if (now > endTime) {
                activePoll.status = 'ENDED';
                await activePoll.save();
            } else {
                throw new Error('An active poll already exists. Please end it first.');
            }
        }

        const poll = new Poll({
            question: data.question,
            options: data.options.map(text => ({
                id: randomUUID(),
                text,
                voteCount: 0
            })),
            duration: data.duration,
            startedAt: Date.now(), // Spec says Number (Unix timestamp)
            status: 'ACTIVE'
        });

        return await poll.save();
    }

    static async getActivePoll(): Promise<IPoll | null> {
        const poll = await Poll.findOne({ status: 'ACTIVE' });
        if (!poll) return null;

        const now = Date.now();
        const endTime = (poll.startedAt || 0) + (poll.duration * 1000);

        if (now > endTime) {
            poll.status = 'ENDED';
            await poll.save();
            return null;
        }
        return poll;
    }

    static async getPollHistory() {
        return await Poll.find().sort({ createdAt: -1 }).limit(10);
    }

    static async endPoll(pollId: string) {
        return await Poll.findByIdAndUpdate(pollId, { status: 'ENDED' }, { new: true });
    }

    // --- Voting ---
    static async submitVote(pollId: string, studentId: string, optionId: string): Promise<IPoll> {
        // 1. Check Student Status
        const student = await Student.findOne({ id: studentId });
        if (student?.isKicked) throw new Error('You have been kicked from the session');

        // 2. Poll Status Check
        const poll = await Poll.findById(pollId);
        if (!poll || poll.status !== 'ACTIVE') throw new Error('Poll is not active');

        // 3. Timer Check (Server Authority)
        const now = Date.now();
        const endTime = (poll.startedAt || 0) + (poll.duration * 1000) + 2000; // 2s Grace
        if (now > endTime) throw new Error('Poll time has expired');

        // 4. Validate Option
        const optionIndex = poll.options.findIndex(o => o.id === optionId);
        if (optionIndex === -1) throw new Error('Invalid option');

        // 5. Transaction/Constraint Check
        try {
            await Vote.create({
                pollId,
                studentId,
                optionId,
                timestamp: now
            });
        } catch (error: any) {
            if (error.code === 11000) throw new Error('You have already voted');
            throw error;
        }

        // 6. Increment count
        poll.options[optionIndex].voteCount += 1;
        await poll.save();

        return poll;
    }


    static async hasStudentVoted(pollId: string, studentId: string): Promise<boolean> {
        const vote = await Vote.exists({ pollId, studentId });
        return !!vote;
    }

    static async getPollResults(pollId: string) {
        return await Poll.findById(pollId);
    }
}
