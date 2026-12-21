// Older links went to one account's check; there's now one check for all
// accounts.
import { redirect } from "next/navigation";

export default function OldMonthlyCheckLink() {
  redirect("/portal/monthly-check");
}
