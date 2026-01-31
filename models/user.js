const mongoose = require("mongoose");
const schema = mongoose.Schema;

const userSchema = new schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' }
});

const user = mongoose.model('User', userSchema);

module.exports = user;