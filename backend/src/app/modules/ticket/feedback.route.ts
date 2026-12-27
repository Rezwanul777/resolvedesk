import {Router} from "express";
import {z} from "zod";
import {auth} from "../../middleware/checkAuth.js";
import {catchAsync} from "../../utils/catchAsync.js";
import {actor} from "../shared/workspace-access.js";
import {FeedbackService} from "./feedback.service.js";

export const feedbackSchema=z.strictObject({
  stars:z.number().int().min(1).max(5),
  comment:z.string().trim().min(1).max(1000).optional(),
});
export const feedbackRouter=Router({mergeParams:true});
feedbackRouter.post("/:ticketId/feedback",auth(),catchAsync(async(req,res)=>{
  const data=await FeedbackService.createFeedback(await actor(req),z.uuid().parse(req.params.ticketId),feedbackSchema.parse(req.body));
  res.status(201).json({data});
}));
