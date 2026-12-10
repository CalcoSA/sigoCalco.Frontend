export interface WordpressUser {
  wordpressUserId: number;
  wordpressUserLogin: string;
  wordpressDisplayName: string;
  wordpressUserEmail: string;
}

export interface User {
  idUser: number;
  wordpressUserId: number;
  userLogin: string;
  userName: string;
  email: string;
  statusUser: boolean;
  idRole: number;
  nameRole: string;
  statusRole: number;
  solutionCenterId: number;
  solutionCenterCode: string;
  solutionCenterName: string;
}

export interface UserCreate {
  wordpressUserId: number;
  userLogin: string;
  userName: string;
  email: string;
  statusUser: boolean;
  idRole: number;
  solutionCenterId: number;
}

export interface UserUpdate {
  idUser: number;
  statusUser: boolean;
  idRole: number;
  solutionCenterId: number;
  email: string;
}

export interface UserCreateForm {
  userLogin: string;
  idRole: number | "";
  solutionCenterId: number | "";
}

export interface UserUpdateForm {
  idRole: number | "";
  solutionCenterId: number | "";
  statusUser: boolean;
}