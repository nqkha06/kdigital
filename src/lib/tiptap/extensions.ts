import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";

/**
 * Bộ extension dùng chung cho trình soạn thảo (client) và render HTML (server).
 * HTML công khai chỉ được sinh từ các node/mark khai báo ở đây — nội dung lạ bị loại bỏ.
 * StarterKit v3 đã gồm Link; cấu hình chỉ cho phép http(s), mailto, tel và đường dẫn nội bộ.
 */
export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    codeBlock: false,
    link: {
      openOnClick: false,
      autolink: true,
      defaultProtocol: "https",
      protocols: ["http", "https", "mailto", "tel"],
      isAllowedUri: (url, ctx) => {
        if (url.startsWith("/") && !url.startsWith("//")) return true;
        return ctx.defaultValidate(url) && /^(https?:|mailto:|tel:)/i.test(url);
      },
      HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null },
    },
  }),
  Image.configure({ inline: false, allowBase64: false }),
];
