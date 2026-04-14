import { useAuth } from "@/hooks/use-auth";
import { ClassListPage } from "@/pages/classes/class-list";

export function MyClassesPage() {
  const { user } = useAuth();
  if (user == null) {
    return null;
  }
  return (
    <ClassListPage instructorIdFilter={user.id} pageTitle="Mis clases" />
  );
}
