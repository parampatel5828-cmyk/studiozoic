import { NextResponse, type NextRequest } from "next/server";
import { dispatchContactInquiry } from "@/lib/mailer";
import { checkContactRateLimit } from "@/lib/rateLimit";
import { validateContactPayload } from "@/lib/validation";

function getClientIdentifier(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous";
}

export async function POST(request: NextRequest) {
  const clientKey = getClientIdentifier(request);
  const rateLimit = checkContactRateLimit(clientKey);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: `Too many inquiry attempts. Please wait ${Math.ceil(
          rateLimit.retryAfterSeconds / 60
        )} minute(s) before trying again.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_JSON",
        message: "Request body must be valid JSON.",
      },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_PAYLOAD",
        message: "Invalid submission payload.",
      },
      { status: 400 }
    );
  }

  const { valid, errors, data } = validateContactPayload(
    rawBody as Record<string, unknown>
  );

  // Silent discard for automated honeypot fills
  if (data.website && data.website.length > 0) {
    return NextResponse.json(
      {
        ok: true,
        code: "ACCEPTED",
        message: "Your inquiry has been received.",
      },
      { status: 200 }
    );
  }

  if (!valid) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please review the highlighted fields and try again.",
        errors,
      },
      { status: 422 }
    );
  }

  try {
    const result = await dispatchContactInquiry(data);

    if (result.delivered) {
      return NextResponse.json(
        {
          ok: true,
          code: "DELIVERED",
          provider: result.provider,
          message:
            "Your inquiry has been transmitted to Studiozoic. We will respond directly to your email.",
        },
        { status: 200 }
      );
    }

    if (result.code === "TRANSPORT_UNCONFIGURED") {
      return NextResponse.json(
        {
          ok: false,
          code: "TRANSPORT_UNCONFIGURED",
          message:
            "Inquiry delivery is currently pending server configuration (RESEND_API_KEY, CONTACT_EMAIL, and FROM_EMAIL). Your brief was validated, but no email was dispatched.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: "DELIVERY_FAILED",
        message:
          "We could not dispatch your inquiry right now. Please try again shortly.",
      },
      { status: 502 }
    );
  } catch (error) {
    console.error("[/api/contact] Unexpected dispatch error:", error);
    return NextResponse.json(
      {
        ok: false,
        code: "SERVER_ERROR",
        message:
          "An unexpected server error occurred while processing your inquiry.",
      },
      { status: 500 }
    );
  }
}
