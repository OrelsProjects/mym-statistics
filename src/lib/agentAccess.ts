/** Regular agents always may use a code. Staff may only when the email is on the messages allowlist. */
export function staffMayUseAgentCode(isStaff: boolean, allowlisted: boolean): boolean {
  return !isStaff || allowlisted;
}
