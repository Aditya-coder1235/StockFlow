import api from "./api";

export const getUsers = async (params = {}) => {
  const { data } = await api.get("/users", { params });
  return data;
};

export const updateUserRole = async (id, role) => {
  const { data } = await api.patch(`/users/${id}/role`, { role });
  return data;
};

export const deleteUser = async (id) => {
  const { data } = await api.delete(`/users/${id}`);
  return data;
};

const userService = { getUsers, updateUserRole, deleteUser };

export default userService;
