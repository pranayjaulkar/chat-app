export type User = {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  createdAt: string;
  updatedAt: string;
};

export type UserFormData = Omit<User, "id" | "fullName" | "createdAt" | "updatedAt"> & { password: string };
