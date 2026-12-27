import { redirect } from "next/navigation";

// Preserve old bookmarks and links.
export default function ProfilePage() {
  redirect("/my-account/profile");
}
