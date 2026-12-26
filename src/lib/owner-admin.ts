import { headers } from "next/headers";
import {
  getIdentity,
  requireIdentity,
  requireTeamRole,
  type VerifiedIdentity,
} from "../../cursor/identity";
import { AuthError, getSessionUser, listedAdminEmail, requireAdmin } from "@/lib/auth";

/** Cursor user id of the app owner. Private-app admin is limited to this person. */
const OWNER_USER_ID = 516926387;

function publishedApp(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export async function requireOwnerAdmin(request: Request): Promise<void> {
  if (!publishedApp()) {
    await requireStandaloneAdmin();
    return;
  }
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    throw new AuthError("Admin access required.", identity.status);
  }
  assertOwnerIdentity(identity);
}

export async function isOwnerAdmin(request?: Request): Promise<boolean> {
  try {
    if (!publishedApp()) {
      const user = await getSessionUser();
      return Boolean(user && (user.is_admin || listedAdminEmail(user.email)));
    }
    const identity = request
      ? await getIdentity(request)
      : await getIdentity(await headers());
    if (!identity.verified) return false;
    assertOwnerIdentity(identity);
    return true;
  } catch {
    return false;
  }
}

async function requireStandaloneAdmin(): Promise<void> {
  const user = await getSessionUser();
  if (user && (user.is_admin || listedAdminEmail(user.email))) return;
  await requireAdmin();
}

function assertOwnerIdentity(identity: VerifiedIdentity): void {
  if (identity.kind !== "person") {
    throw new AuthError("Admin access required.", 403);
  }
  if (identity.appVisibility === "team") {
    const admin = requireTeamRole(identity, ["admin"]);
    if (admin instanceof Response) {
      throw new AuthError("Admin access required.", 403);
    }
    return;
  }
  if (identity.appVisibility !== "private" || identity.userId !== OWNER_USER_ID) {
    throw new AuthError("Admin access required.", 403);
  }
}
