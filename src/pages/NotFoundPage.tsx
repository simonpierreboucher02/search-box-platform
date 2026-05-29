import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="text-5xl font-bold">404</h1>
      <p className="mt-3 text-muted-foreground">
        That theme or document doesn’t exist.
      </p>
      <Link to={routes.home()} className="mt-6 inline-block">
        <Button>Back to home</Button>
      </Link>
    </div>
  );
}
