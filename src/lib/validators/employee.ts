import { z } from "zod";

export const createEmployeeSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(8, "Initial password must be at least 8 characters").optional(),
  role: z.enum(["SUPER_ADMIN", "HR_MANAGER", "DEPT_MANAGER", "EMPLOYEE"]).default("EMPLOYEE"),
  employeeCode: z.string().min(2, "Employee code required"),
  firstName: z.string().min(1, "First name required"),
  lastName: z.string().min(1, "Last name required"),
  phone: z.string().optional().nullable(),
  emergencyName: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),
  emergencyRelation: z.string().optional().nullable(),
  jobTitle: z.string().min(2, "Job title required"),
  departmentId: z.string().min(1, "Department required"),
  managerId: z.string().optional().nullable(),
  joiningDate: z.string().min(1, "Joining date required"),
  status: z.enum(["ACTIVE", "PROBATION", "ON_LEAVE", "TERMINATED"]).default("ACTIVE"),
});

export const updateEmployeeSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional().nullable(),
  emergencyName: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),
  emergencyRelation: z.string().optional().nullable(),
  jobTitle: z.string().min(2).optional(),
  departmentId: z.string().min(1).optional(),
  managerId: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "PROBATION", "ON_LEAVE", "TERMINATED"]).optional(),
  role: z.enum(["SUPER_ADMIN", "HR_MANAGER", "DEPT_MANAGER", "EMPLOYEE"]).optional(),
});
