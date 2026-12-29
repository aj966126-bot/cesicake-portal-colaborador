export type EmploymentStatus = "active" | "on_leave" | "suspended" | "terminated";

export type EmploymentType =
  | "indefinite"
  | "fixed_term"
  | "temporary"
  | "internship"
  | "other";

export interface PortalDepartment {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface PortalPosition {
  id: string;
  departmentId: string;
  name: string;
  description: string | null;
  supervisorPositionId: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface PortalEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  departmentId: string | null;
  positionId: string | null;
  supervisorEmployeeId: string | null;
  profileId: string | null;
  hireDate: string;
  employmentType: EmploymentType;
  employmentStatus: EmploymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PortalEmployeeSummary extends Pick<
  PortalEmployee,
  | "id"
  | "employeeCode"
  | "firstName"
  | "lastName"
  | "hireDate"
  | "employmentStatus"
> {
  departmentName: string | null;
  positionName: string | null;
  supervisorName: string | null;
}
