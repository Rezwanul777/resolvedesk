import ejs from "ejs";

const templates = {
  registrationOtp: `
    <h1>Verify your ResolveDesk account</h1>
    <p>Hello <%= name %>,</p>
    <p>Your email verification code is <strong><%= otp %></strong>.</p>
    <p>This code expires in <%= expirationMinutes %> minutes.</p>
  `,
  welcome: `
    <h1>Welcome to ResolveDesk</h1>
    <p>Hello <%= name %>, your account is ready.</p>
  `,
  forgotPassword: `
    <h1>Reset your ResolveDesk password</h1>
    <p>Hello <%= name %>,</p>
    <p>Your password reset code is <strong><%= otp %></strong>.</p>
    <p>This code expires in <%= expirationMinutes %> minutes.</p>
  `,
  passwordResetSuccess: `
    <h1>Password changed</h1>
    <p>Hello <%= name %>, your ResolveDesk password has been updated.</p>
  `,
};

type TemplateName = keyof typeof templates;

export function renderEmail(
  name: TemplateName,
  data: Record<string, string | number>,
): string {
  return ejs.render(templates[name], data);
}
