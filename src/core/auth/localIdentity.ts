/**
 * 本地版身份常量（非 React 模块，可被 store 等纯逻辑层安全引用）。
 */

export type AppRole = 'student' | 'admin';

export interface Profile {
  id: string;
  nickname: string;
  role: AppRole;
}

export interface LocalUser {
  id: string;
  email: string;
}

export const LOCAL_USER_ID = 'local-user';
export const LOCAL_NICKNAME = '本地学员';

export const LOCAL_USER: LocalUser = {
  id: LOCAL_USER_ID,
  email: 'local@piano.local',
};

export const LOCAL_PROFILE: Profile = {
  id: LOCAL_USER_ID,
  nickname: LOCAL_NICKNAME,
  role: 'admin',
};
