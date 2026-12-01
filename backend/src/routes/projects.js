const router = require("express").Router();
const auth = require("../middleware/auth");
const { loadProject, requireRole } = require("../middleware/projectRole");
const c = require("../controllers/projectController");

router.use(auth);

router.post("/", c.create);
router.get("/", c.list);

router.get("/:id", loadProject, c.getOne);
router.put("/:id", loadProject, requireRole("owner", "admin"), c.update);
router.delete("/:id", loadProject, requireRole("owner"), c.remove);

router.post("/:id/admins", loadProject, requireRole("owner"), c.addAdmin);
router.delete("/:id/admins/:userId", loadProject, requireRole("owner"), c.removeAdmin);

router.post("/:id/teams", loadProject, requireRole("owner", "admin"), c.addTeam);
router.delete("/:id/teams/:userId", loadProject, requireRole("owner", "admin"), c.removeTeam);

module.exports = router;