import assert from "node:assert/strict";
import test from "node:test";
import {
  AttachmentUploadIdsSchema,
  CreateUploadIntentSchema,
} from "../src/app/modules/attachments/attachment.validation.js";
import {
  CreateFeedbackSchema,
  CreateMessageSchema,
  ReopenTicketSchema,
} from "../src/app/modules/ticket/ticket.validation.js";
import {
  CreateArticleSchema,
  CreateArticleVersionSchema,
  PublishArticleSchema,
} from "../src/app/modules/article/article.validation.js";
import {
  CreateSavedReplySchema,
  UpdateSavedReplySchema,
} from "../src/app/modules/saved-reply/saved-reply.validation.js";
import { LoginZodSchema } from "../src/app/modules/auth/authValidation.js";
import { UpdateManagerSettingsSchema } from "../src/app/modules/workspace-settings/workspace-settings.validation.js";

const uuid = (digit: string) => `${digit.repeat(8)}-${digit.repeat(4)}-4${digit.repeat(3)}-8${digit.repeat(3)}-${digit.repeat(12)}`;

test("login accepts existing non-complex passwords while requiring credentials", () => {
  assert.equal(LoginZodSchema.safeParse({ email: "agent@example.com", password: "password123" }).success, true);
  assert.equal(LoginZodSchema.safeParse({ email: "agent@example.com", password: "" }).success, false);
  assert.equal(LoginZodSchema.safeParse({ email: "not-an-email", password: "password123" }).success, false);
});

test("manager workspace settings validate workspace details and persistable preferences", () => {
  const valid = {
    name: "Northwind Store",
    supportEmail: null,
    website: "https://northwind.example",
    emailAlerts: true,
    slaAlerts: false,
    ticketAlerts: true,
  };
  assert.equal(UpdateManagerSettingsSchema.safeParse(valid).success, true);
  assert.equal(UpdateManagerSettingsSchema.safeParse({ ...valid, supportEmail: "not-an-email" }).success, false);
  assert.equal(UpdateManagerSettingsSchema.safeParse({ ...valid, website: "not-a-url" }).success, false);
  assert.equal(UpdateManagerSettingsSchema.safeParse({ ...valid, name: " " }).success, false);
});

test("upload intents enforce file type, name, and size boundaries", () => {
  const valid = {
    workspaceId: uuid("1"),
    fileName: "invoice.pdf",
    contentType: "application/pdf",
    bytes: 10 * 1024 * 1024,
  };
  assert.equal(CreateUploadIntentSchema.safeParse(valid).success, true);
  assert.equal(CreateUploadIntentSchema.safeParse({ ...valid, bytes: valid.bytes + 1 }).success, false);
  assert.equal(CreateUploadIntentSchema.safeParse({ ...valid, fileName: "../invoice.pdf" }).success, false);
  assert.equal(CreateUploadIntentSchema.safeParse({ ...valid, contentType: "text/html" }).success, false);
});

test("messages reject customer-visible mentions and duplicate or excessive attachments", () => {
  const ids = Array.from({ length: 6 }, (_, index) => uuid(String(index + 1)));
  assert.equal(
    CreateMessageSchema.safeParse({
      body: "Please review this.",
      visibility: "PUBLIC",
      mentionMemberIds: [ids[0]],
    }).success,
    false,
  );
  assert.equal(
    CreateMessageSchema.safeParse({
      body: "Please review this.",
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

test("ticket reopen requests require a non-empty bounded reason", () => {
  assert.equal(ReopenTicketSchema.safeParse({ reason: "The issue is still happening." }).success, true);
  assert.equal(ReopenTicketSchema.safeParse({ reason: "  " }).success, false);
  assert.equal(ReopenTicketSchema.safeParse({ reason: "x".repeat(5001) }).success, false);
});
