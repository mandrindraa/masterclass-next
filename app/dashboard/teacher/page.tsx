import { Card } from "@/components/ui/card";
import { BarChart3, BookOpen, Users } from "lucide-react";

export default function TeacherDashboard() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Teacher Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage your courses and grades
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "My Courses", value: 0, icon: BookOpen },
          { label: "Classes", value: 0, icon: Users },
          { label: "Pending Grades", value: 0, icon: BarChart3 },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="relative overflow-hidden p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                    {stat.value}
                  </p>
                </div>
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-0.5 bg-linear-to-r from-primary/0 via-primary/50 to-primary/0" />
            </Card>
          );
        })}
      </div>
    </div>
  );
}
