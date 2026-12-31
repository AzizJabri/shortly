const router = require("express").Router()
const {visitLink} = require("../controllers/redirect")
const {asyncHandler} = require("../middlewares/errors")

router.get("/:id", asyncHandler(visitLink))

module.exports = router
