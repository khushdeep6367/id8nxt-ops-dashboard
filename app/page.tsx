import Dashboard from "../components/Dashboard";
import { defaultUsage } from "../lib/usage";

export default function Page() {
  return <Dashboard initial={defaultUsage()} />;
}
