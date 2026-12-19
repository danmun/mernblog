const mongoose = require('mongoose');

// single document, identified by `key`, holds the current profile picture
const ProfilePictureSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
    },
    // base64 data URL, e.g. "data:image/jpeg;base64,..."
    image: {
        type: String,
        required: true,
    },
    updatedOn: {
        type: Date,
        default: Date.now,
    },
});

const ProfilePicture = mongoose.model('ProfilePicture', ProfilePictureSchema);
module.exports = ProfilePicture;
