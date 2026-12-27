import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCOUNTS_COOKIE_NAME,
  createAccountsToken,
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

    if (username.length < 3) {
      return NextResponse.json(
        { error: "Username must be at least 3 characters." },
        { status: 400 }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters." },
        { status: 400 }
      );
    }

    if (findDemoAccount(username)) {
      return NextResponse.json(
        { error: `"${username}" is a reserved demo account. Choose a different username.` },
        { status: 409 }
      );
    }

    const cookieStore = await cookies();
    const existing = await verifyAccountsToken(
      cookieStore.get(ACCOUNTS_COOKIE_NAME)?.value
    );

    if (
      existing.some(
        (acc) => acc.username.toLowerCase() === username.toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: `Account "${username}" already exists. Please sign in instead.` },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(username, password);
    const updatedAccounts = [
      ...existing,
      { username, passwordHash, role: "Coordinator" },
    ];

    const accountsToken = await createAccountsToken(updatedAccounts);
    const sessionToken = await createSessionToken(username);

    const response = NextResponse.json({ ok: true, username });
    response.cookies.set(ACCOUNTS_COOKIE_NAME, accountsToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to create account. Please try again." },
      { status: 400 }
    );
  }
}
