// server.js

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const qrcode = require('qrcode');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// --- MongoDB Connection ---
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// --- Mongoose Schemas ---
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'student', 'warden', 'guard'], required: true },
    email: { type: String, required: true, unique: true },
});

const outpassSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'used'], default: 'pending' },
    qrCode: { type: String },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Outpass = mongoose.model('Outpass', outpassSchema);

// --- Middleware ---
const auth = (roles) => async (req, res, next) => {
    try {
        const token = req.header('Authorization').replace('Bearer ', '');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findOne({ _id: decoded.userId, role: { $in: roles } });

        if (!user) {
            throw new Error();
        }

        req.token = token;
        req.user = user;
        next();
    } catch (error) {
        res.status(401).send({ error: 'Please authenticate.' });
    }
};

// --- Nodemailer Transport ---
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// --- Helper Functions ---
const sendEmail = async (to, subject, text) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to,
        subject,
        text,
    };
    await transporter.sendMail(mailOptions);
};

// --- Routes ---

// Auth Routes
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        console.log(`--- Login attempt for username: ${username} ---`); // DEBUG

        const user = await User.findOne({ username });

        if (!user) {
            console.log('DEBUG: User not found in database.'); // DEBUG
            return res.status(400).send({ error: 'Invalid login credentials' });
        }
        
        console.log('DEBUG: User found in database:', user.username); // DEBUG
        
        const isMatch = await bcrypt.compare(password, user.password);
        console.log(`DEBUG: Password match result for ${username}: ${isMatch}`); // DEBUG

        if (!isMatch) {
            console.log('DEBUG: Passwords do not match.'); // DEBUG
            return res.status(400).send({ error: 'Invalid login credentials' });
        }
        
        console.log(`DEBUG: Login successful for ${username}. Generating token.`); // DEBUG
        const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
        res.send({ user, token });

    } catch (error) {
        console.error('DEBUG: An error occurred during login process:', error); // DEBUG
        res.status(500).send(error);
    }
});


// Admin Routes
app.post('/api/admin/create-user', auth(['admin']), async (req, res) => {
    try {
        const { username, password, role, email } = req.body;
        const hashedPassword = await bcrypt.hash(password, 8);
        const user = new User({ username, password: hashedPassword, role, email });
        await user.save();
        res.status(201).send(user);
    } catch (error) {
        res.status(400).send(error);
    }
});

// Student Routes
app.post('/api/student/request-outpass', auth(['student']), async (req, res) => {
    try {
        const { reason, fromDate, toDate } = req.body;
        const outpass = new Outpass({
            studentId: req.user._id,
            reason,
            fromDate,
            toDate,
        });
        await outpass.save();
        
        const warden = await User.findOne({ role: 'warden' });
        if (warden) {
            await sendEmail(warden.email, 'New Outpass Request', `A new outpass has been requested by ${req.user.username}.`);
        }

        res.status(201).send(outpass);
    } catch (error) {
        res.status(400).send(error);
    }
});

app.get('/api/student/outpasses', auth(['student']), async (req, res) => {
    try {
        const outpasses = await Outpass.find({ studentId: req.user._id }).sort({ createdAt: -1 });
        res.send(outpasses);
    } catch (error) {
        res.status(500).send(error);
    }
});


// Warden Routes
app.get('/api/warden/outpasses', auth(['warden']), async (req, res) => {
    try {
        const outpasses = await Outpass.find({ status: 'pending' }).populate('studentId', 'username').sort({ createdAt: -1 });
        res.send(outpasses);
    } catch (error) {
        res.status(500).send(error);
    }
});

// NEW: Warden history route
app.get('/api/warden/outpasses/history', auth(['warden']), async (req, res) => {
    try {
        const outpasses = await Outpass.find({ status: { $in: ['approved', 'rejected', 'used'] } }).populate('studentId', 'username').sort({ updatedAt: -1 });
        res.send(outpasses);
    } catch (error) {
        res.status(500).send(error);
    }
});


app.post('/api/warden/approve-outpass/:id', auth(['warden']), async (req, res) => {
    try {
        const outpass = await Outpass.findByIdAndUpdate(req.params.id, { status: 'approved' }, { new: true }).populate('studentId');
        if (!outpass) {
            return res.status(404).send();
        }
        
        const qrData = JSON.stringify({ outpassId: outpass._id, studentId: outpass.studentId._id });
        const qrCodeImage = await qrcode.toDataURL(qrData);
        outpass.qrCode = qrCodeImage;
        await outpass.save();

        await sendEmail(outpass.studentId.email, 'Outpass Approved', 'Your outpass request has been approved.');

        res.send(outpass);
    } catch (error) {
        res.status(400).send(error);
    }
});

app.post('/api/warden/reject-outpass/:id', auth(['warden']), async (req, res) => {
    try {
        const outpass = await Outpass.findByIdAndUpdate(req.params.id, { status: 'rejected' }, { new: true }).populate('studentId');
        if (!outpass) {
            return res.status(404).send();
        }
        
        await sendEmail(outpass.studentId.email, 'Outpass Rejected', 'Your outpass request has been rejected.');

        res.send(outpass);
    } catch (error) {
        res.status(400).send(error);
    }
});

// Guard Routes
app.post('/api/guard/verify-outpass', auth(['guard']), async (req, res) => {
    try {
        console.log("--- Guard Verification Attempt ---"); // DEBUG
        const { qrCodeData } = req.body;
        console.log("DEBUG: Received QR Data:", qrCodeData); // DEBUG

        const { outpassId } = JSON.parse(qrCodeData);
        console.log("DEBUG: Parsed outpassId:", outpassId); // DEBUG

        const outpass = await Outpass.findById(outpassId);
        
        if (!outpass) {
            console.log("DEBUG: Outpass not found in database for ID:", outpassId); // DEBUG
            return res.status(400).send({ error: 'Invalid or expired outpass.' });
        }

        console.log("DEBUG: Found outpass. Current status:", outpass.status); // DEBUG

        if (outpass.status !== 'approved') {
            console.log("DEBUG: Outpass status is not 'approved'. Verification failed."); // DEBUG
            return res.status(400).send({ error: 'Invalid or expired outpass.' });
        }

        console.log("DEBUG: Outpass is valid and approved. Updating status to 'used'."); // DEBUG
        outpass.status = 'used';
        await outpass.save();
        res.send({ message: 'Outpass verified successfully.' });
    } catch (error) {
        console.error("DEBUG: An error occurred during verification:", error.message); // DEBUG
        res.status(400).send({ error: 'Invalid QR code.' });
    }
});

// NEW: Guard history route
app.get('/api/guard/outpasses/history', auth(['guard']), async (req, res) => {
    try {
        const outpasses = await Outpass.find({ status: 'used' }).populate('studentId', 'username').sort({ updatedAt: -1 });
        res.send(outpasses);
    } catch (error) {
        res.status(500).send(error);
    }
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
