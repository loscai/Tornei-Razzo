import { Suspense } from "react";
import ObsOverlay from "@/components/ObsOverlay";

export default function ObsPage() {
  return (
    <Suspense fallback={null}>
      <ObsOverlay />
    </Suspense>
  );
}
