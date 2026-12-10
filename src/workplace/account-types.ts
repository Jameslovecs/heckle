export interface AccountProfile {
  company: string | null;
  createdAt: number;
  updatedAt: number;
}
export interface AuthConfiguration {
  configured: boolean;
  firebase?: {
    apiKey: string;
    projectId: string;
    authDomain: string;
    appId: string;
  };
  emulator: boolean;
}
