import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { STAFF_ROLES } from "../shared/workspace-access.js";
import { SavedReplyController } from "./saved-reply.controller.js";
import { CreateSavedReplySchema, UpdateSavedReplySchema } from "./saved-reply.validation.js";

const router = Router();

router.get("/", auth(...STAFF_ROLES), SavedReplyController.list);
router.post("/", auth(...STAFF_ROLES), validedRequest(CreateSavedReplySchema), SavedReplyController.create);
router.patch("/:replyId", auth(...STAFF_ROLES), validedRequest(UpdateSavedReplySchema), SavedReplyController.update);
router.delete("/:replyId", auth(...STAFF_ROLES), SavedReplyController.remove);

export const SavedReplyRoutes = router;
