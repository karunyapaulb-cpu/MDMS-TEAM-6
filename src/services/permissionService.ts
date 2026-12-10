import http from "./http";

export interface RolePermission {
  role: string;
  permission: string;
  allowed: boolean;
}

export async function getPermissions():
  Promise<RolePermission[]> {
  const response =
    await http.get<RolePermission[]>(
      "/permissions",
    );

  return response.data;
}

export async function updatePermission(
  permission: RolePermission,
): Promise<void> {
  await http.put(
    "/permissions",
    permission,
  );
}
