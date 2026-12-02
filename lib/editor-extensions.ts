import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";

// Shared by the browser editor and the server HTML-to-JSON conversion.
export function documentExtensions() {
  return [StarterKit.configure({ heading: { levels: [1, 2, 3] }, underline: false, link: false }), Underline];
}
