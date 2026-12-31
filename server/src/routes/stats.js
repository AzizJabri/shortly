const router = require("express").Router()
const {
    getStats,
    getStatsPremium,
    getLinksCreatedToday,
    getTop10Links,
    getClicksSeries,
    getLinkStats,
} = require("../controllers/stats")
const {isPremium} = require("../middlewares/isPremium")
const {asyncHandler} = require("../middlewares/errors")

router.get("/", asyncHandler(getStats))

router.get("/premium", isPremium, asyncHandler(getStatsPremium))

router.get("/today", asyncHandler(getLinksCreatedToday))

router.get("/top", asyncHandler(getTop10Links))

router.get("/clicks", isPremium, asyncHandler(getClicksSeries))

router.get("/links/:id", isPremium, asyncHandler(getLinkStats))

module.exports = router
