import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { SavedReplyController } from "./saved-reply.controller.js";
import { UpdateSavedReplySchema } from "./saved-reply.validation.js";

const router = Router({mergeParams:true});

router.get("/", auth(), SavedReplyController.list);
router.post("/", auth(), SavedReplyController.create);
router.patch("/:replyId", auth(), validedRequest(UpdateSavedReplySchema), SavedReplyController.update);
router.delete("/:replyId", auth(), SavedReplyController.remove);

export const SavedReplyRoutes = router;
