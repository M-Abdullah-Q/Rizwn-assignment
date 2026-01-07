import mongoose, { Schema, Document } from 'mongoose';

// --- Student Schema ---
export interface IStudent extends Document {
    id: string; // UUID from client
    name: string;
    isKicked: boolean;
    socketId: string;
}

const StudentSchema = new Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    isKicked: { type: Boolean, default: false },
    socketId: { type: String, required: true }
});

export const Student = mongoose.model<IStudent>('Student', StudentSchema);


// --- Poll Schema ---
export interface IPoll extends Document {
    id: string; // We can use _id as id or add explicit id field if needed, keeping _id for now but referencing as string in interface
    question: string;
    options: {
        id: string;
        text: string;
        voteCount: number;
    }[];
    correctOptionId?: string;
    status: 'WAITING' | 'ACTIVE' | 'ENDED';
    startedAt: number | null; // Unix timestamp
    duration: number; // in seconds
    createdAt: number;
}

const PollSchema = new Schema({
    question: { type: String, required: true },
    options: [
        {
            id: { type: String, required: true }, // generated UUID or simple ID
            text: { type: String, required: true },
            voteCount: { type: Number, default: 0 }
        }
    ],
    correctOptionId: { type: String },
    status: { type: String, enum: ['WAITING', 'ACTIVE', 'ENDED'], default: 'WAITING' },
    startedAt: { type: Number, default: null },
    duration: { type: Number, required: true },
    createdAt: { type: Number, default: () => Date.now() }
}, { timestamps: false }); // We manage timestamps manually

export const Poll = mongoose.model<IPoll>('Poll', PollSchema);


// --- Vote Schema ---
export interface IVote extends Document {
    pollId: string;
    studentId: string;
    optionId: string;
    timestamp: number;
}

const VoteSchema = new Schema({
    pollId: { type: String, required: true, ref: 'Poll' },
    studentId: { type: String, required: true, ref: 'Student' }, // referencing internal ID or uuid? Spec says string UUID
    optionId: { type: String, required: true },
    timestamp: { type: Number, default: () => Date.now() }
});

// Critical Constraint: Unique vote per student per poll
VoteSchema.index({ pollId: 1, studentId: 1 }, { unique: true });

export const Vote = mongoose.model<IVote>('Vote', VoteSchema);
