import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { EmptyState } from "../components/ui/EmptyState";

export default function NotFound() {
  return <Panel><EmptyState icon={Compass} title="Página no encontrada" body="Esta sección no existe." action={<Link className="text-sm text-gold" to="/">Ir a tus carpetas</Link>} /></Panel>;
}
