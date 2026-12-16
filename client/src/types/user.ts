export type User = {
  id: string;
  username: string;
  email?: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  about?: string | null;
  avatarUrl?: string | null;
  online?: boolean;
  lastSeenAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UserFormData = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
};

export type UpdateProfileData = {
  about?: string | null;
  firstName?: string;
  lastName?: string;
};
