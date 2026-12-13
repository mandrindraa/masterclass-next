export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentCode: string;
  birthDate: string | null;
  gender: "MALE" | "FEMALE";
  user: {
    email: string;
    status: string;
  };
  class: {
    name: string;
    level: string;
  };
  academicYear: {
    label: string;
  };
}

export interface CreateStudentForm {
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
  gender: "MALE" | "FEMALE";
  classId: string;
  academicYearId: string;
}

export interface ClassOption {
  id: string;
  name: string;
  level: string;
  academicYearId: string;
}

export interface AcademicYearOption {
  id: string;
  label: string;
  isActive: boolean;
}
