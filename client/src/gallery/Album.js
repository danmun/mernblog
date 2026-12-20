import React from "react";
import { makeStyles } from "@material-ui/core/styles";
import Card from "@material-ui/core/Card";
import CardActionArea from "@material-ui/core/CardActionArea";
import CardContent from "@material-ui/core/CardContent";
import CardMedia from "@material-ui/core/CardMedia";
import Typography from "@material-ui/core/Typography";
import PropTypes from "prop-types";

function Album(props) {
    const classes = useStyles();
    const { album, onClick } = props;
    return (
        <Card className={classes.card}>
            {/* the whole tile is the click target, so keyboard and hover states cover all of it */}
            <CardActionArea className={classes.action} onClick={onClick}>
                <CardMedia
                    className={classes.media}
                    image={album.thumb}
                    title="Title"
                />

                <CardContent className={classes.content}>
                    <Typography gutterBottom variant="h5" component="h2">
                        {album.title}
                        <br />
                        <Typography color="textSecondary">
                            {dateToStr(album.createdOn)}
                        </Typography>
                    </Typography>
                    <Typography variant="body2" color="textSecondary" component="p">
                        {album.description}
                    </Typography>
                </CardContent>
            </CardActionArea>
        </Card>
    );
}

function dateToStr(date){
    return new Date(date).toLocaleString("ja-JP", {
        year: "numeric", month: "numeric", day: "numeric",
        hour: "2-digit", minute: "2-digit"
    });
}

const useStyles = makeStyles({
    card: {
        width: "100%",
        maxWidth: 350,
        minWidth: 280,
        // fill the grid cell so every card in a row is the same height
        flex: 1,
        display: "flex",
        flexDirection: "column",
    },
    action: {
        flexGrow: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        justifyContent: "flex-start",
        textAlign: "left",
    },
    media: {
        height: 280,
    },
    content: {
        flexGrow: 1,
    },
});

Album.propTypes = {
    album: PropTypes.object,
    onClick: PropTypes.func,
};

export default Album;
