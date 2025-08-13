const bcrypt = require('bcryptjs');
const password = 'admin123';
const saltRounds = 8; // This must match the salt rounds used in your app

bcrypt.hash(password, saltRounds, function(err, hash) {
    if (err) {
        console.error("Error hashing password:", err);
        return;
    }
    console.log("--- New Admin Password Hash ---");
    console.log("Copy this entire line and update your MongoDB admin user:");
    console.log(hash);
});