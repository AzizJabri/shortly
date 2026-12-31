const router = require("express").Router()
const {createLink, getLinks, deleteLink, bulkDeleteLinks, getLink, updateLink, generateQRCode} = require("../controllers/links")
const {isPremium} = require("../middlewares/isPremium")
const {asyncHandler} = require("../middlewares/errors")

router.post("/", asyncHandler(createLink))

router.get("/", asyncHandler(getLinks))

router.post("/bulk-delete", asyncHandler(bulkDeleteLinks))

router.delete("/:id", asyncHandler(deleteLink))

router.get("/:id", asyncHandler(getLink))

router.patch("/:id", asyncHandler(updateLink))

router.get("/:id/qr", isPremium, asyncHandler(generateQRCode))

module.exports = router
