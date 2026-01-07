import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import mongoose from 'mongoose';
import { setupSocketHandlers } from './socket';
import { PollService } from './modules/poll/poll.service';

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

// Make io accessible in routes
app.set('io', io);

setupSocketHandlers(io);

// --- REST API Endpoints ---

// 1. State Recovery (Page Load)
app.get('/api/poll/current', async (req, res) => {
    try {
        const studentId = req.headers['x-student-id'] as string;
        const poll = await PollService.getActivePoll();

        // If no active poll, return minimal sync info
        if (!poll) {
            res.json({
                poll: null,
                serverTime: Date.now()
            });
            return;
        }

        let hasVoted = false;
        let student = null;

        if (studentId) {
            hasVoted = await PollService.hasStudentVoted(poll.id, studentId);
            student = await PollService.getStudent(studentId);
        }

        res.json({
            poll,
            serverTime: Date.now(),
            hasVoted,
            student
        });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// 2. Poll History (Teacher)
app.get('/api/poll/history', async (req: any, res: any) => {
    try {
        const history = await PollService.getPollHistory();
        res.json(history);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// 3. Kick Student (Teacher)
app.post('/api/poll/kick', async (req: any, res: any) => {
    try {
        const { studentId } = req.body;
        if (!studentId) {
            res.status(400).json({ error: 'Student ID required' });
            return;
        }

        const student = await PollService.kickStudent(studentId as string);
        if (student && student.socketId) {
            // Emit to specific socket
            const io = req.app.get('io');
            io.to(student.socketId).emit('STUDENT_KICKED', { reason: 'Teacher removed you from session' });
            // Optionally disconnect
            // io.sockets.sockets.get(student.socketId)?.disconnect(true);
        }

        res.json({ success: true, student });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});


// DB Connection
mongoose.connect('mongodb://localhost:27017/live-polling-v2')
    .then(() => console.log('MongoDB Connected'))
    .catch(err => {
        console.error('MongoDB Connect Error', err);
    });

const PORT = 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
