import React, { useState } from "react";
import { Avatar, Button, Grid, Typography } from "@material-ui/core";
import CameraIcon from "@material-ui/icons/CameraAlt";
import CircularProgressButton from "./CircularProgressButton";
import { removeProfilePicture, setProfilePicture } from "../api/profile";
import PropTypes from "prop-types";

// size of the saved square picture in px; kept small so the data URL fits the server's limit
const SIZE = 200;
const INPUT_ID = "profile-picture-input";

const styles = {
    saveButton: {
        backgroundColor: "#1976d2",
        color: "#ffffff",
    },
    pictureButton: {
        position: "relative",
        display: "inline-block",
        cursor: "pointer",
        borderRadius: "50%",
    },
    // camera sits centred over the circle, white on a faint dark disc so it reads on any picture
    cameraOverlay: {
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        color: "#ffffff",
        backgroundColor: "rgba(0, 0, 0, 0.4)",
        borderRadius: "50%",
        width: 72,
        height: 72,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
};

// reads the chosen file, centre-crops it to a square and returns a JPEG data URL
function toSquareJpegDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                const side = Math.min(img.width, img.height);
                const sx = (img.width - side) / 2;
                const sy = (img.height - side) / 2;
                const canvas = document.createElement("canvas");
                canvas.width = SIZE;
                canvas.height = SIZE;
                const ctx = canvas.getContext("2d");
                // white behind transparent PNGs, otherwise JPEG turns them black
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, SIZE, SIZE);
                ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);
                resolve(canvas.toDataURL("image/jpeg", 0.85));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function ProfilePictureManager(props) {
    const [preview, setPreview] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [isRemoving, setIsRemoving] = useState(false);

    const onFileChosen = (event) => {
        const file = event.target.files[0];
        if (!file) return;
        setMessage("");
        toSquareJpegDataUrl(file)
            .then((dataUrl) => setPreview(dataUrl))
            .catch(() => setMessage("Could not read that image."));
    };

    const save = () => {
        setIsSubmitting(true);
        setMessage("");
        setProfilePicture(preview)
            .then((res) => {
                setIsSubmitting(false);
                if (res.success) {
                    props.onSaved(preview);
                } else {
                    setMessage(res.error || "Could not save the picture.");
                }
            })
            .catch(() => {
                setIsSubmitting(false);
                setMessage("Could not save the picture.");
            });
    };

    const remove = () => {
        setIsRemoving(true);
        setMessage("");
        removeProfilePicture()
            .then((res) => {
                setIsRemoving(false);
                if (res.success) {
                    setPreview(null);
                    props.onRemoved();
                } else {
                    setMessage(res.error || "Could not remove the picture.");
                }
            })
            .catch(() => {
                setIsRemoving(false);
                setMessage("Could not remove the picture.");
            });
    };

    return (
        <Grid container direction="column" alignItems="center" spacing={2}>
            <Grid item>
                {/* clicking the circle opens the file picker; the native input is hidden */}
                <label htmlFor={INPUT_ID} style={styles.pictureButton}>
                    <Avatar
                        src={preview || props.current || undefined}
                        style={{ width: 150, height: 150 }}
                    />
                    {!preview && (
                        <div style={styles.cameraOverlay}>
                            <CameraIcon style={{ fontSize: 48 }} />
                        </div>
                    )}
                </label>
                <input
                    id={INPUT_ID}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={onFileChosen}
                    style={{ display: "none" }}
                />
            </Grid>
            {message && (
                <Grid item>
                    <Typography color="error">{message}</Typography>
                </Grid>
            )}
            {/* one action at a time: Save when a new image is chosen, otherwise Remove if one is saved */}
            <Grid item>
                {preview || !props.current ? (
                    <CircularProgressButton
                        loading={isSubmitting}
                        disabled={!preview}
                        onClick={save}
                        variant="contained"
                        style={preview ? styles.saveButton : undefined}
                    >
                        Save
                    </CircularProgressButton>
                ) : (
                    <Button
                        onClick={remove}
                        disabled={isRemoving}
                        color="secondary"
                        variant="outlined"
                    >
                        Remove picture
                    </Button>
                )}
            </Grid>
        </Grid>
    );
}

ProfilePictureManager.propTypes = {
    current: PropTypes.string,
    onSaved: PropTypes.func.isRequired,
    onRemoved: PropTypes.func.isRequired,
};

export default ProfilePictureManager;
