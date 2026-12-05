export type Principal = {
  principalType?: string;
  principalId?: string;
  authenticator?: string;
  issuer?: string;
  attributes?: Readonly<Record<string, unknown>>;
} | null | undefined;

export function isOwnerPrincipal(principal: Principal) {
  return principal?.principalType === "user" &&
    principal.authenticator === "better-auth-owner" &&
    principal.issuer === "eve-commerce-owner" &&
    principal.attributes?.role === "owner" &&
    principal.principalId?.startsWith("better-auth:") === true;
}

export function ownerActor(auth: { current?: Principal; initiator?: Principal; }) {
  if (!isOwnerPrincipal(auth.current) || !isOwnerPrincipal(auth.initiator) ||
    auth.current?.principalId !== auth.initiator?.principalId) return null;
  return auth.current!.principalId!.slice("better-auth:".length);
}
