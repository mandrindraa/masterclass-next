export interface AcademicYearOption {
  id: string;
  label: string;
  isActive: boolean;
}

export interface SchoolClass {
  id: string;
  name: string;
  level: string;
  academicYearId: string;
  academicYear: { id: string; label: string };
}
