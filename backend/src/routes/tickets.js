const router = require("express").Router();
const auth = require("../middleware/auth");
const c = require("../controllers/ticketController");

router.use(auth);

router.post("/", c.create);
router.get("/", c.list);
router.get("/:id", c.loadTicket, c.getOne);
router.put("/:id", c.loadTicket, c.update);
router.delete("/:id", c.loadTicket, c.remove);

module.exports = router;