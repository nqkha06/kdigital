/**
 * Chạy trong <head> trước lần vẽ đầu tiên để gắn class `dark` nếu người dùng đã chọn,
 * tránh nháy giao diện. Mặc định: light (theo định hướng thiết kế).
 */
const script = `(function(){try{var t=localStorage.getItem("kd-theme");if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
