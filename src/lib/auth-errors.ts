// Wording shown when signup fails. A message that says an address is already
// registered confirms to a stranger that the account exists, so that case gets
// the same neutral sentence any other failure would get.
const DUPLICATE_ACCOUNT =
  /already (?:been )?registered|already exists|user_already_exists|email_exists|email address has already been registered/i;

export const NEUTRAL_SIGNUP_ERROR =
  "We couldn't create an account with that email. If you already have one, sign in or reset your password.";

export function signupErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (DUPLICATE_ACCOUNT.test(message)) return NEUTRAL_SIGNUP_ERROR;
  return message || "An unexpected error occurred";
}
