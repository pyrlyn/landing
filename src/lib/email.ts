// Linear-time email check shared by the newsletter form and the local mock server.
const WHITESPACE = /\s/;

export function isValidEmail(email: string): boolean {
  const parts = email.split("@");
  if (parts.length !== 2 || WHITESPACE.test(email)) return false;
  const [local, domain] = parts;
  // The domain needs at least one character on each side of a separating dot.
  return local.length > 0 && domain.slice(1, -1).includes(".");
}
