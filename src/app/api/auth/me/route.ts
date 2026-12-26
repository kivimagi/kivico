import { getSessionUser } from "@/lib/auth";
import { handleRouteError } from "@/lib/http";
import { isAdminActor } from "@/lib/owner-admin";
import { demoCheckoutAllowed, stripeConfigured } from "@/lib/stripe";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    const isAdmin = await isAdminActor(request);
    return Response.json({
      user: user
        ? {
            id: user.id,
            email: user.email,
            name: user.name,
            isAdmin,
          }
        : null,
      adminTestMode: Boolean(user && isAdmin),
      stripeConfigured: stripeConfigured(),
      demoCheckout: demoCheckoutAllowed(),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
