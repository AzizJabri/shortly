const router = require("express").Router()
const {createAnonymousLink, getAnonymousLinks} = require("../controllers/anonymousLinks")
const {asyncHandler} = require("../middlewares/errors")
const {anonymousLimiter} = require("../utils/limiter")

router.post("/", anonymousLimiter, asyncHandler(createAnonymousLink))

router.get("/", asyncHandler(getAnonymousLinks))

module.exports = router
