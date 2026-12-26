import { getSessionUser } from "@/lib/auth";
import { handleRouteError } from "@/lib/http";
import { demoCheckoutAllowed, stripeConfigured } from "@/lib/stripe";

export async function GET() {
  try {
    const user = await getSessionUser();
    return Response.json({
      user: user
        ? { id: user.id, email: user.email, name: user.name, isAdmin: user.is_admin }
        : null,
      stripeConfigured: stripeConfigured(),
      demoCheckout: demoCheckoutAllowed(),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
