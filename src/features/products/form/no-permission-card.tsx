import { messages } from "@/lib/messages";
import { Card, CardContent } from "@/components/ui/primitives";

export function NoPermissionCard() {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-muted-foreground text-sm">
          {messages.common.noPermission}
        </p>
      </CardContent>
    </Card>
  );
}
