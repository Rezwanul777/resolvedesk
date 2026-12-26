import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { ArticleController } from "./article.controller.js";
import {
  CreateArticleVersionSchema,
  PublishArticleSchema,
} from "./article.validation.js";

const router = Router({mergeParams:true});

router.get(
  "/",
  auth(),
  ArticleController.list,
);
router.get(
  "/:articleId",
  auth(),
  ArticleController.getById,
);
router.post(
  "/",
  auth(),
  ArticleController.create,
);
router.post(
  "/:articleId/versions",
  auth(),
  validedRequest(CreateArticleVersionSchema),
  ArticleController.createVersion,
);
router.put(
  "/:articleId/publication",
  auth(),
  validedRequest(PublishArticleSchema),
  ArticleController.updatePublication,
);

export const ArticleRoutes = router;
