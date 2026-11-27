import { demoUsers } from "@/mocks/seed";
import type { User } from "@/types/domain";

export interface MockAuthService {
  findUserForRole(roleId: string): User | null;
  getUserById(userId: string): User | null;
}

export const mockAuthService: MockAuthService = {
  findUserForRole(roleId) {
    return demoUsers.find((user) => user.roleId === roleId) ?? null;
  },
  getUserById(userId) {
    return demoUsers.find((user) => user.id === userId) ?? null;
  },
};
