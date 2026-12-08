/**
 * The rows of Administration -> User permission: one row per menu item on the
 * left, with the four grants the matrix offers (view, add, edit, delete).
 * The view grant is the page's own permission, so it opens and closes the menu
 * exactly like a Laravel resource permission opens a route.
 */
import { sections } from "@/lib/navigation";
import type { Permission } from "@/types/domain";

export interface MenuPermissionRow {
  id: string;
  group: string;
  label: string;
  href: string;
  view: Permission;
  add: Permission;
  edit: Permission;
  remove: Permission;
}

/** Permission key for one action of a menu row, e.g. "products:edit". */
const action = (resource: string, verb: string): Permission =>
  `${resource}:${verb}`;

export const menuPermissionRows: MenuPermissionRow[] = sections.flatMap(
  (section) =>
    section.pages.flatMap((navPage) =>
      navPage.tabs.map((tab) => {
        const resource = tab.permission.split(":")[0] ?? tab.permission;
        return {
          id: `${navPage.id}:${tab.href}`,
          group: section.label,
          label: tab.label,
          href: tab.href,
          view: tab.permission,
          add: action(resource, "add"),
          edit: action(resource, "edit"),
          remove: action(resource, "delete"),
        };
      }),
    ),
);

/** The four grants of a row, in the order the matrix shows them. */
export const menuPermissionActions = [
  { key: "view", label: "View" },
  { key: "add", label: "Add" },
  { key: "edit", label: "Edit" },
  { key: "remove", label: "Delete" },
] as const;

export type MenuPermissionAction =
  (typeof menuPermissionActions)[number]["key"];
