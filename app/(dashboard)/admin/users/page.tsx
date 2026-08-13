import { UserCog } from "lucide-react";
import { setUserActiveAction } from "@/app/(dashboard)/office/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { adminUsers } from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

export default async function AdminUsersPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const users = await adminUsers(user);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.admin.usersTitle}</h1>
        <p className="page-subtitle">{ru.admin.usersSubtitle}</p>
      </div>
      <Card>
        <CardContent className="divide-y divide-border p-6">
          {users.slice(0, 50).map((item) => (
            <div
              className="flex items-center justify-between gap-4 py-3"
              key={item.id}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <UserCog className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-medium">{item.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {ru.roles[item.role]}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={item.active ? "success" : "destructive"}>
                  {item.active ? ru.common.active : ru.common.inactive}
                </Badge>
                <form action={setUserActiveAction}>
                  <input type="hidden" name="userId" value={item.id} />
                  <input
                    type="hidden"
                    name="active"
                    value={String(!item.active)}
                  />
                  <Button size="sm" variant="outline" type="submit">
                    {item.active ? ru.common.disable : ru.common.enable}
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
