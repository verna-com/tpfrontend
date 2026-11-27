import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../prisma/prisma.service";
import { unprocessable } from "../common/problem";
import type { SessionUser } from "../common/scope";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(
    username: string,
    password: string,
  ): Promise<{ token: string; user: SessionUser }> {
    const row = await this.prisma.user.findFirst({
      where: { OR: [{ username }, { id: username }] },
    });
    // Users are keyed by email-style usernames; accept the email too.
    const user =
      row ??
      (await this.prisma.user.findFirst({
        where: { username: { equals: username, mode: "insensitive" } },
      }));
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw unprocessable("Invalid username or password");
    }
    const payload: SessionUser = {
      id: user.id,
      name: user.name,
      roleId: user.roleId,
      username: user.username,
      maxDiscountPct: user.maxDiscountPct,
      companyAccess: (user.companyAccess as string[] | null) ?? [],
      branchAccess: (user.branchAccess as string[] | null) ?? [],
    };
    const token = await this.jwt.signAsync({
      sub: user.id,
      username: user.username,
      roleId: user.roleId,
    });
    return { token, user: payload };
  }
}
