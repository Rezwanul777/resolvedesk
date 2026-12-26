import assert from "node:assert/strict";
import test from "node:test";
import {
  AttachmentUploadIdsSchema,
  CreateUploadIntentSchema,
} from "../src/app/modules/attachments/attachment.validation.js";
import { feedbackSchema as CreateFeedbackSchema } from "../src/app/modules/ticket/feedback.route.js";
import { sendRequest } from "../src/app/modules/ticket/messages/send.js";
const CreateMessageSchema=sendRequest.shape.body;
import {
  CreateArticleSchema,
  CreateArticleVersionSchema,
  PublishArticleSchema,
} from "../src/app/modules/article/article.validation.js";
import {
  CreateSavedReplySchema,
  UpdateSavedReplySchema,
} from "../src/app/modules/saved-reply/saved-reply.validation.js";
import { createWorkspaceSchema as CreateWorkspaceSchema } from "../src/app/modules/workspace/workspace.validation.js";

const uuid = (digit: string) => `${digit.repeat(8)}-${digit.repeat(4)}-4${digit.repeat(3)}-8${digit.repeat(3)}-${digit.repeat(12)}`;

test("upload intents enforce file type, name, and size boundaries", () => {
  const valid = {
    workspaceId: uuid("1"),
    fileName: "invoice.pdf",
    contentType: "application/pdf",
    bytes: 10 * 1024 * 1024,
  };
  assert.equal(CreateUploadIntentSchema.safeParse(valid).success, true);
  assert.equal(
    CreateUploadIntentSchema.safeParse({
      ...valid,
      fileName: "archive.zip",
      contentType: "application/zip",
    }).success,
    false,
  );
  assert.equal(CreateUploadIntentSchema.safeParse({ ...valid, bytes: valid.bytes + 1 }).success, false);
  assert.equal(CreateUploadIntentSchema.safeParse({ ...valid, fileName: "../invoice.pdf" }).success, false);
  assert.equal(CreateUploadIntentSchema.safeParse({ ...valid, contentType: "not-a-mime-type" }).success, false);
});

test("messages reject customer-visible mentions and duplicate or excessive attachments", () => {
  const ids = Array.from({ length: 6 }, (_, index) => uuid(String(index + 1)));
  assert.equal(
    CreateMessageSchema.safeParse({
      body: "Please review this.",clientMessageId:"test",
      visibility: "PUBLIC",
      mentionMemberIds: [ids[0]],
    }).success,
    false,
  );
  assert.equal(
    CreateMessageSchema.safeParse({
      body: "Please review this.",clientMessageId:"test",
      visibility: "INTERNAL",
      mentionMemberIds: [uuid("2")],
    }).success,
    true,
  );
  assert.equal(AttachmentUploadIdsSchema.safeParse(ids.slice(0, 5)).success, true);
  assert.equal(AttachmentUploadIdsSchema.safeParse(ids).success, false);
  assert.equal(AttachmentUploadIdsSchema.safeParse([ids[0], ids[0]]).success, false);
});

test("saved replies and articles validate scope, immutable versions, and publication actions", () => {
  const workspaceId = uuid("3");
  assert.equal(
    CreateSavedReplySchema.safeParse({
      workspaceId,
      title: "Greeting",
      body: "Hello {{name}}",
      scope: "shared",
    }).success,
    true,
  );
  assert.equal(UpdateSavedReplySchema.safeParse({}).success, false);

  const articleInput = { workspaceId, categoryId: uuid("4"), title: "Guide", body: "Article body" };
  assert.equal(CreateArticleSchema.safeParse(articleInput).success, true);
  assert.equal(CreateArticleVersionSchema.safeParse({ title: "Updated guide", body: "New draft" }).success, true);
  assert.equal(PublishArticleSchema.safeParse({ action: "publish", versionId: uuid("5") }).success, true);
  assert.equal(PublishArticleSchema.safeParse({ action: "withdraw" }).success, true);
  assert.equal(PublishArticleSchema.safeParse({ action: "publish" }).success, false);
});

test("feedback requires one to five stars and bounds optional comments", () => {
  assert.equal(CreateFeedbackSchema.safeParse({ stars: 1 }).success, true);
  assert.equal(CreateFeedbackSchema.safeParse({ stars: 5, comment: "Helpful support." }).success, true);
  assert.equal(CreateFeedbackSchema.safeParse({ stars: 0 }).success, false);
  assert.equal(CreateFeedbackSchema.safeParse({ stars: 6 }).success, false);
  assert.equal(CreateFeedbackSchema.safeParse({ stars: 5, comment: "x".repeat(1001) }).success, false);
});

test("workspace creation requires a valid name, slug, and IANA time zone", () => {
  const input = { name: "Support", slug: "support-team", timeZone: "Asia/Dhaka" };
  assert.equal(CreateWorkspaceSchema.safeParse(input).success, true);
  assert.equal(CreateWorkspaceSchema.safeParse({ ...input, slug: "Support Team" }).success, false);
  assert.equal(CreateWorkspaceSchema.safeParse({ ...input, timeZone: "Not/AZone" }).success, false);
});
