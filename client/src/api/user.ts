import type { UpdateProfileData, User, UserFormData } from "@/types/user";
import { api } from "./axiosInstance";
import { fakeUser, wait } from "./fake";
import { flags } from "./featureFlags";
import { useUserStore } from "@/hooks/useUserStore";

export const getUser = async () => {
  const res = await api.get("/users/me");
  return res.data;
};

export const loginUser = async (data: { username: string; password: string }) => {
  const res = await api.post("/auth/login", data);
  return res.data;
};

export const signupUser = async (data: UserFormData) => {
  const res = await api.post("/auth/signup", data);
  return res.data;
};

export const getUserById = async (userId: string): Promise<User | null> => {
  if (!flags.userLookup) {
    await wait(150);
    return fakeUser(userId);
  }
  const res = await api.get(`/users/${userId}`);
  return res.data;
};

export const searchUsers = async (q: string): Promise<User[]> => {
  if (!flags.userLookup) {
    await wait(150);
    return [];
  }
  const res = await api.get("/users/search", { params: { q, size: 10 } });
  return res.data;
};

export const updateProfile = async (data: UpdateProfileData): Promise<User> => {
  if (!flags.userLookup) {
    await wait();
    const current = useUserStore.getState().user as User;
    return { ...current, ...data } as User;
  }
  const res = await api.patch("/users/me", data);
  return res.data;
};

export const uploadAvatar = async (file: File): Promise<User> => {
  if (!flags.avatarUpload) {
    await wait();
    const current = useUserStore.getState().user as User;
    return { ...current, avatarUrl: URL.createObjectURL(file) };
  }
  const form = new FormData();
  form.append("file", file);
  const res = await api.post("/users/me/avatar", form);
  return res.data;
};

export const deleteAvatar = async (): Promise<User> => {
  if (!flags.avatarUpload) {
    await wait();
    const current = useUserStore.getState().user as User;
    return { ...current, avatarUrl: null };
  }
  const res = await api.delete("/users/me/avatar");
  return res.data;
};
