import api from "./api";

export const getUsers = async (params = {}) => {
  const { data } = await api.get("/users", { params });
  return data;
};

export const updateUserRole = async (id, role) => {
  const { data } = await api.patch(`/users/${id}/role`, { role });
  return data;
};

const userService = { getUsers, updateUserRole };

export default userService;
