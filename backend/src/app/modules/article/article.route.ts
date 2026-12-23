import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { MANAGER_ROLES, STAFF_ROLES } from "../shared/workspace-access.js";
import { ArticleController } from "./article.controller.js";
import {
  CreateArticleSchema,
  CreateArticleVersionSchema,
  PublishArticleSchema,
} from "./article.validation.js";

const router = Router();

router.get(
  "/",
  auth(Role.CUSTOMER, ...STAFF_ROLES),
  ArticleController.list,
);
router.get(
  "/:articleId",
  auth(Role.CUSTOMER, ...STAFF_ROLES),
  ArticleController.getById,
);
router.post(
  "/",
  auth(...STAFF_ROLES),
  validedRequest(CreateArticleSchema),
  ArticleController.create,
);
router.post(
  "/:articleId/versions",
  auth(...STAFF_ROLES),
  validedRequest(CreateArticleVersionSchema),
  ArticleController.createVersion,
);
router.put(
  "/:articleId/publication",
  auth(...MANAGER_ROLES),
  validedRequest(PublishArticleSchema),
  ArticleController.updatePublication,
);

export const ArticleRoutes = router;
