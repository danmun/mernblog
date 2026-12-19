import React from "react";
import Grid from "@material-ui/core/Grid";
import PropTypes from "prop-types";

function SlideContainer(props) {
    // "center" by default; pass "stretch" to make items in a row share the tallest item's height
    const alignItems = props.alignItems || "center";
    return (
        <div style={styles.container}>
            {" "}
            {/* this padding should match with padding in app.js' swipeableview */}
            <Grid
                container
                spacing={1}
                direction="row"
                alignItems={alignItems}
                justify={"center"}
            >
                {props.children}
            </Grid>
        </div>
    );
}

const styles = {
    container: {
        padding: 5,
        maxWidth: "100vw",
        maxHeight: "95vh",
    },
};

SlideContainer.propTypes = {
    children: PropTypes.any,
    alignItems: PropTypes.string,
};

export default SlideContainer;
