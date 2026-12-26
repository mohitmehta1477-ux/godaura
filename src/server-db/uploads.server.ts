import { homedir } from "node:os";
import path from "node:path";

/** Folder where uploaded photos are saved. Kept outside the app build so redeploys don't erase it. */
export function uploadDir() {
  return process.env.UPLOAD_DIR || path.join(homedir(), "thegoddessaura-uploads");
}
