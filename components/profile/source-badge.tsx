import { Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ru } from "@/locales/ru";

export function SourceBadge(): React.ReactElement {
  return (
    <Badge variant="secondary" className="gap-1.5 font-medium">
      <Database className="h-3 w-3" />
      {ru.common.source1c}
    </Badge>
  );
}
