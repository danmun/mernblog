let baseUrl = require("./config.json").baseUrl;

// public: returns the data URL of the current picture, or null if none is set
export async function fetchProfilePicture() {
    return fetch(`${baseUrl}/profile-picture`)
        .then((response) => response.json())
        .then((json) => json.image);
}

// admin only: sends the picture as a base64 data URL
// admin only: deletes the saved picture so the default icon is shown again
export async function removeProfilePicture() {
    return fetch(`${baseUrl}/profile-picture`, {
        method: "DELETE",
        credentials: "include",
    }).then((res) =>
        res
            .json()
            .catch(() => ({}))
            .then((json) => ({ ...json, success: res.ok }))
    );
}

// admin only: sends the picture as a base64 data URL
export async function setProfilePicture(image) {
    return fetch(`${baseUrl}/profile-picture`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ image: image }),
    }).then((res) =>
        res
            .json()
            .catch(() => ({}))
            .then((json) => ({ ...json, success: res.ok }))
    );
}
