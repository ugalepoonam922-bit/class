import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCOUNTS_COOKIE_NAME,
  constantTimeEqual,
  createSessionToken,
  findDemoAccount,
  hashPassword,
  SESSION_COOKIE_NAME,
  verifyAccountsToken,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };

    const username = body.username?.trim() ?? "";
    const password = body.password ?? "";

    // 1. Check fixed demo accounts (admin, coordinator, hod)
    const demo = findDemoAccount(username);
    let authenticatedUsername: string | null = null;

    if (demo && demo.password === password) {
      authenticatedUsername = demo.username;
    } else {
      // 2. Check registered accounts saved in signed HttpOnly cookie
      const cookieStore = await cookies();
      const registered = await verifyAccountsToken(
        cookieStore.get(ACCOUNTS_COOKIE_NAME)?.value
      );
      const match = registered.find(
        (acc) => acc.username.toLowerCase() === username.toLowerCase()
      );
      if (match) {
        const candidateHash = await hashPassword(match.username, password);
        if (constantTimeEqual(candidateHash, match.passwordHash)) {
          authenticatedUsername = match.username;
        }
      }
    }

    if (!authenticatedUsername) {
      return NextResponse.json(
        {
          error:
            "Invalid username or password. Use a demo account (admin, coordinator, hod) or Sign up to create one.",
        },
        { status: 401 }
      );
    }

    const token = await createSessionToken(authenticatedUsername);
    const response = NextResponse.json({
      ok: true,
      username: authenticatedUsername,
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in. Please try again." },
      { status: 400 }
    );
  }
}
