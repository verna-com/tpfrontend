import { Body, Controller, Get, Post, Res } from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { Public } from "./public.decorator";
import { CurrentUser, type SessionUser } from "../common/scope";
import { unprocessable } from "../common/problem";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Username/password login (OTP per the PDF is a later enhancement). */
  @Public()
  @Post("login")
  async login(
    @Body() body: { username?: string; password?: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const username = body.username?.trim();
    const password = body.password ?? "";
    if (!username || !password) throw unprocessable("Username and password are required");
    const result = await this.auth.login(username, password);
    response.cookie("access_token", result.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 12 * 60 * 60 * 1000,
    });
    return { user: result.user };
  }

  @Get("session")
  session(@CurrentUser() user: SessionUser | undefined) {
    return { user: user ?? null };
  }

  @Post("logout")
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie("access_token", { path: "/" });
    return { ok: true };
  }
}
