import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { encryptPII, hashPassword } from "../src/lib/crypto";

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log("Database already seeded. Skipping.");
    return;
  }

  console.log("Seeding Vellum HR database...");

  // 1. Departments
  const engDept = await prisma.department.create({
    data: { name: "Engineering", code: "ENG" },
  });
  const hrDept = await prisma.department.create({
    data: { name: "People & Culture", code: "PPL" },
  });
  const designDept = await prisma.department.create({
    data: { name: "Product Design", code: "DES" },
  });
  const financeDept = await prisma.department.create({
    data: { name: "Finance & Ops", code: "FIN" },
  });

  // 2. Leave Policies
  await prisma.leavePolicy.createMany({
    data: [
      { leaveType: "CASUAL", annualQuota: 12, requiresApproval: true, description: "Personal & short-notice time off" },
      { leaveType: "SICK", annualQuota: 10, requiresApproval: true, description: "Medical recovery & wellness" },
      { leaveType: "EARNED", annualQuota: 18, requiresApproval: true, description: "Planned annual vacation" },
      { leaveType: "UNPAID", annualQuota: 30, requiresApproval: true, description: "Extended unpaid leave" },
    ],
  });

  // 3. Holidays
  const year = new Date().getFullYear();
  await prisma.holiday.createMany({
    data: [
      { name: "New Year's Day", date: new Date(`${year}-01-01T00:00:00.000Z`), isOptional: false },
      { name: "Spring Equinox Holiday", date: new Date(`${year}-03-20T00:00:00.000Z`), isOptional: true },
      { name: "Independence Day", date: new Date(`${year}-07-04T00:00:00.000Z`), isOptional: false },
      { name: "Labor Day", date: new Date(`${year}-09-07T00:00:00.000Z`), isOptional: false },
      { name: "Thanksgiving Break", date: new Date(`${year}-11-26T00:00:00.000Z`), isOptional: false },
      { name: "Winter Solstice / Year-End", date: new Date(`${year}-12-25T00:00:00.000Z`), isOptional: false },
    ],
  });

  const passwordHash = await hashPassword("Password123!");

  // 4. HR Manager / Super Admin
  const hrUser = await prisma.user.create({
    data: {
      email: "hr@vellumhr.local",
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });
  const hrEmp = await prisma.employee.create({
    data: {
      userId: hrUser.id,
      employeeCode: "VLM-001",
      firstName: "Elena",
      lastName: "Vance",
      phoneEncrypted: encryptPII("+1-555-0101"),
      emergencyName: "Marcus Vance",
      emergencyPhoneEncrypted: encryptPII("+1-555-0199"),
      emergencyRelation: "Spouse",
      jobTitle: "VP of People & Operations",
      departmentId: hrDept.id,
      joiningDate: new Date(`${year - 2}-02-15T00:00:00.000Z`),
      status: "ACTIVE",
    },
  });
  await prisma.department.update({ where: { id: hrDept.id }, data: { headId: hrEmp.id } });

  // 5. Department Manager
  const mgrUser = await prisma.user.create({
    data: {
      email: "manager@vellumhr.local",
      passwordHash,
      role: "DEPT_MANAGER",
      isActive: true,
    },
  });
  const mgrEmp = await prisma.employee.create({
    data: {
      userId: mgrUser.id,
      employeeCode: "VLM-002",
      firstName: "Julian",
      lastName: "Mercer",
      phoneEncrypted: encryptPII("+1-555-0102"),
      emergencyName: "Clara Mercer",
      emergencyPhoneEncrypted: encryptPII("+1-555-0188"),
      emergencyRelation: "Sister",
      jobTitle: "Director of Engineering",
      departmentId: engDept.id,
      managerId: hrEmp.id,
      joiningDate: new Date(`${year - 2}-05-10T00:00:00.000Z`),
      status: "ACTIVE",
    },
  });
  await prisma.department.update({ where: { id: engDept.id }, data: { headId: mgrEmp.id } });

  // 6. Employees
  const emp1User = await prisma.user.create({
    data: {
      email: "alex@vellumhr.local",
      passwordHash,
      role: "EMPLOYEE",
      isActive: true,
    },
  });
  const emp1 = await prisma.employee.create({
    data: {
      userId: emp1User.id,
      employeeCode: "VLM-003",
      firstName: "Alex",
      lastName: "Rivera",
      phoneEncrypted: encryptPII("+1-555-0103"),
      emergencyName: "Sofia Rivera",
      emergencyPhoneEncrypted: encryptPII("+1-555-0177"),
      emergencyRelation: "Mother",
      jobTitle: "Senior Full-Stack Engineer",
      departmentId: engDept.id,
      managerId: mgrEmp.id,
      joiningDate: new Date(`${year - 1}-03-01T00:00:00.000Z`),
      status: "ACTIVE",
    },
  });

  const emp2User = await prisma.user.create({
    data: {
      email: "maya@vellumhr.local",
      passwordHash,
      role: "EMPLOYEE",
      isActive: true,
    },
  });
  const emp2 = await prisma.employee.create({
    data: {
      userId: emp2User.id,
      employeeCode: "VLM-004",
      firstName: "Maya",
      lastName: "Lin",
      phoneEncrypted: encryptPII("+1-555-0104"),
      emergencyName: "David Lin",
      emergencyPhoneEncrypted: encryptPII("+1-555-0166"),
      emergencyRelation: "Partner",
      jobTitle: "Lead Product Designer",
      departmentId: designDept.id,
      managerId: mgrEmp.id,
      joiningDate: new Date(`${year}-01-12T00:00:00.000Z`),
      status: "PROBATION",
    },
  });

  const emp3User = await prisma.user.create({
    data: {
      email: "noah@vellumhr.local",
      passwordHash,
      role: "EMPLOYEE",
      isActive: true,
    },
  });
  const emp3 = await prisma.employee.create({
    data: {
      userId: emp3User.id,
      employeeCode: "VLM-005",
      firstName: "Noah",
      lastName: "Kowalski",
      phoneEncrypted: encryptPII("+1-555-0105"),
      jobTitle: "Financial Controller",
      departmentId: financeDept.id,
      managerId: hrEmp.id,
      joiningDate: new Date(`${year - 1}-09-14T00:00:00.000Z`),
      status: "ACTIVE",
    },
  });

  const allEmployees = [hrEmp, mgrEmp, emp1, emp2, emp3];

  // 7. Leave Balances for current year
  for (const emp of allEmployees) {
    await prisma.leaveBalance.createMany({
      data: [
        { employeeId: emp.id, leaveType: "CASUAL", year, allocated: 12, used: emp.id === emp1.id ? 2 : 0 },
        { employeeId: emp.id, leaveType: "SICK", year, allocated: 10, used: emp.id === emp2.id ? 1 : 0 },
        { employeeId: emp.id, leaveType: "EARNED", year, allocated: 18, used: 0 },
        { employeeId: emp.id, leaveType: "UNPAID", year, allocated: 30, used: 0 },
      ],
    });
  }

  // 8. Salary Structures
  const salaries = [
    { employeeId: hrEmp.id, baseSalary: 9500, hraAllowance: 2000, transportAllowance: 400, taxDeduction: 1800, pfDeduction: 600 },
    { employeeId: mgrEmp.id, baseSalary: 10500, hraAllowance: 2200, transportAllowance: 400, taxDeduction: 2100, pfDeduction: 650 },
    { employeeId: emp1.id, baseSalary: 8200, hraAllowance: 1600, transportAllowance: 300, taxDeduction: 1450, pfDeduction: 500 },
    { employeeId: emp2.id, baseSalary: 7800, hraAllowance: 1500, transportAllowance: 300, taxDeduction: 1350, pfDeduction: 480 },
    { employeeId: emp3.id, baseSalary: 7500, hraAllowance: 1400, transportAllowance: 300, taxDeduction: 1250, pfDeduction: 450 },
  ];
  await prisma.salaryStructure.createMany({ data: salaries });

  // 9. Sample Pending Leave Request for Manager Approval Queue
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekEnd = new Date(nextWeek);
  nextWeekEnd.setDate(nextWeekEnd.getDate() + 1);
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp1.id,
      leaveType: "CASUAL",
      startDate: nextWeek,
      endDate: nextWeekEnd,
      totalDays: 2,
      reason: "Family out-of-town commitment",
      status: "PENDING",
    },
  });

  // 10. Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: "Q4 Performance & Goal Check-Ins Open",
        body: "Department managers will schedule 1:1 reviews over the next two weeks. Please ensure your self-reflections are updated.",
        authorId: hrUser.id,
      },
      {
        title: "Updated Hybrid Shift Roster Policy",
        body: "Core collaboration hours are 10:00 AM – 4:00 PM local time. Missed clock-ins can be regularized directly in the Attendance tab.",
        authorId: hrUser.id,
      },
    ],
  });

  // 11. Initial Audit Log
  await prisma.auditLog.create({
    data: {
      actorId: hrUser.id,
      action: "SYSTEM_SEED",
      entityType: "System",
      entityId: "bootstrap",
      metadataJson: JSON.stringify({ employeesSeeded: allEmployees.length }),
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
