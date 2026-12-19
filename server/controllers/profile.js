const ProfilePicture = require('../../models/ProfilePictureSchema');

const PICTURE_KEY = 'main';
// express.json() accepts 100kb bodies by default, so keep the image string well under that
const MAX_IMAGE_LENGTH = 80 * 1024;
const IMAGE_PATTERN = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/;

// public: anyone visiting the site can load the picture
const read = async (req, res) => {
    try {
        const picture = await ProfilePicture.findOne({key: PICTURE_KEY});
        res.send({image: picture ? picture.image : null});
    } catch (err) {
        res.status(500).send(err);
    }
}

// admin only (route is guarded by auth.enforce)
const update = async (req, res) => {
    const {image} = req.body;

    if (typeof image !== 'string' || !IMAGE_PATTERN.test(image)) {
        return res.status(400).send({error: 'Image must be a base64 JPEG or PNG data URL'});
    }
    if (image.length > MAX_IMAGE_LENGTH) {
        return res.status(413).send({error: 'Image is too large'});
    }

    try {
        await ProfilePicture.findOneAndUpdate(
            {key: PICTURE_KEY},
            {image: image, updatedOn: Date.now()},
            {upsert: true, new: true}
        );
        res.send({image: image});
    } catch (err) {
        res.status(500).send(err);
    }
}

// admin only (route is guarded by auth.enforce); deleting means the default icon is shown again
const remove = async (req, res) => {
    try {
        await ProfilePicture.deleteOne({key: PICTURE_KEY});
        res.send({image: null});
    } catch (err) {
        res.status(500).send(err);
    }
}

module.exports = {
    read: read,
    update: update,
    remove: remove,
}
